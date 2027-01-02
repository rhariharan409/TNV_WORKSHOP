import crypto from 'node:crypto';
import { getAdminClient } from './_supabase.js';
import { buildBatchIcsString } from '../src/lib/batchIcs.js';

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    return res.status(200).end();
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const batchId = String(req.query?.batchId || '').trim();
  const rawToken = String(req.query?.token || '').trim();

  if (!batchId || !rawToken || rawToken.length < 16) {
    return res.status(401).json({ error: 'Missing or invalid calendar feed token' });
  }

  try {
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const adminClient = getAdminClient();

    const { data: tokenRow, error: tokErr } = await adminClient
      .from('batch_calendar_tokens')
      .select('id, batch_id, student_id, revoked_at')
      .eq('batch_id', batchId)
      .eq('token_hash', tokenHash)
      .is('revoked_at', null)
      .maybeSingle();

    if (tokErr || !tokenRow) {
      return res.status(401).json({ error: 'Calendar feed token is invalid or revoked' });
    }

    const { data: enrollmentRow } = await adminClient
      .from('batch_enrollments')
      .select('id, status')
      .eq('batch_id', batchId)
      .eq('student_id', tokenRow.student_id)
      .in('status', ['confirmed', 'completed'])
      .maybeSingle();

    if (!enrollmentRow) {
      return res.status(403).json({ error: 'Active batch membership is required for this feed' });
    }

    const { data: batchRow, error: batchErr } = await adminClient
      .from('batches')
      .select('id, name, timezone, mode, venue, calendar_feed_version, course:courses(title)')
      .eq('id', batchId)
      .maybeSingle();

    if (batchErr || !batchRow) {
      return res.status(404).json({ error: 'Batch not found' });
    }

    const { data: itemRows } = await adminClient
      .from('batch_items')
      .select('id, kind, title, opens_at, closes_at, feed_sequence')
      .eq('batch_id', batchId)
      .order('opens_at', { ascending: true });

    const courseObj = Array.isArray(batchRow.course) ? batchRow.course[0] : batchRow.course;
    const icsBody = buildBatchIcsString({
      batchId: batchRow.id,
      batchName: batchRow.name,
      courseTitle: courseObj?.title || batchRow.name,
      timezone: batchRow.timezone || 'Asia/Kolkata',
      mode: batchRow.mode,
      venue: batchRow.venue,
      feedVersion: batchRow.calendar_feed_version || 1,
      items: itemRows || [],
    });

    res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
    res.setHeader('Content-Disposition', `inline; filename="batch-${batchRow.id}.ics"`);
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    return res.status(200).send(icsBody);
  } catch (err) {
    return res.status(500).json({ error: err?.message || 'Unable to generate calendar feed' });
  }
}
