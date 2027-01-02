// Shared RFC 5545 ICS builder & parser used by Student Calendar download,
// Calendar Upload (.ics), and the /api/batch-calendar subscription endpoint.

function pad2(n) {
  return String(n).padStart(2, '0');
}

export function formatIcsUtcTimestamp(isoOrDate) {
  const d = isoOrDate instanceof Date ? isoOrDate : new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) {
    return formatIcsUtcTimestamp(new Date());
  }
  return (
    d.getUTCFullYear() +
    pad2(d.getUTCMonth() + 1) +
    pad2(d.getUTCDate()) +
    'T' +
    pad2(d.getUTCHours()) +
    pad2(d.getUTCMinutes()) +
    pad2(d.getUTCSeconds()) +
    'Z'
  );
}

export function escapeIcsText(val) {
  return String(val ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

export function buildBatchIcsString(payload) {
  const timezone = payload.timezone || 'Asia/Kolkata';
  const batchName = payload.batchName || 'Cohort Batch';
  const courseTitle = payload.courseTitle || batchName;
  const calName = `${courseTitle} - ${batchName}`;
  const dtStamp = formatIcsUtcTimestamp(payload.now || new Date());
  const feedVersion = Number(payload.feedVersion || 1);

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//TNV Workshop//Batch Calendar//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcsText(calName)}`,
    `X-WR-TIMEZONE:${escapeIcsText(timezone)}`,
    `X-TNV-FEED-VERSION:${feedVersion}`,
  ];

  const items = Array.isArray(payload.items) ? payload.items : [];
  for (const item of items) {
    const startDate = new Date(item.opens_at);
    if (Number.isNaN(startDate.getTime())) continue;

    let endDate = item.closes_at ? new Date(item.closes_at) : null;
    if (!endDate || Number.isNaN(endDate.getTime()) || endDate <= startDate) {
      endDate = new Date(startDate.getTime() + 60 * 60 * 1000);
    }

    const kindLabel = String(item.kind || 'event').replace('_', ' ').toUpperCase();
    const sequence = Math.max(0, Number(item.feed_sequence || 0));
    const locationText =
      payload.mode === 'in_person' && payload.venue
        ? payload.venue
        : payload.mode === 'hybrid' && payload.venue
        ? `${payload.venue} / Online in Batch Home`
        : 'Open Batch Home in LMS when session unlocks';

    lines.push(
      'BEGIN:VEVENT',
      `UID:batch-item-${item.id}@tnvworkshop`,
      `DTSTAMP:${dtStamp}`,
      `DTSTART:${formatIcsUtcTimestamp(startDate)}`,
      `DTEND:${formatIcsUtcTimestamp(endDate)}`,
      `SEQUENCE:${sequence}`,
      `SUMMARY:${escapeIcsText(`[${kindLabel}] ${item.title}`)}`,
      `DESCRIPTION:${escapeIcsText(`${courseTitle} (${batchName}) · Timezone: ${timezone}`)}`,
      `LOCATION:${escapeIcsText(locationText)}`,
      `X-TNV-TYPE:${escapeIcsText(item.kind || 'live_class')}`,
      'STATUS:CONFIRMED',
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${escapeIcsText(`Starts in 10 minutes: ${item.title}`)}`,
      'TRIGGER:-PT10M',
      'END:VALARM',
      'END:VEVENT'
    );
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n') + '\r\n';
}

function parseIcsDateValue(rawVal) {
  const cleaned = String(rawVal || '').trim();
  // Support 20260601T123000Z or 20260601T180000 or 20260601
  const match = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/i.exec(cleaned);
  if (!match) {
    const parsed = new Date(cleaned);
    return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
  }
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const hour = Number(match[4] || 0);
  const minute = Number(match[5] || 0);
  const second = Number(match[6] || 0);
  const isUtc = Boolean(match[7]);

  const dt = isUtc
    ? new Date(Date.UTC(year, month, day, hour, minute, second))
    : new Date(year, month, day, hour, minute, second);
  return Number.isNaN(dt.getTime()) ? null : dt.toISOString();
}

export function parseIcsEvents(icsText) {
  // Unfold RFC 5545 folded lines (CRLF/LF followed by space or tab)
  const unfolded = String(icsText || '').replace(/\r?\n[ \t]/g, '');
  const rawLines = unfolded.split(/\r?\n/);
  const events = [];
  let current = null;

  for (const line of rawLines) {
    const trimmed = line.trim();
    if (trimmed === 'BEGIN:VEVENT') {
      current = { kind: 'live_class', title: '', opensAtIso: null, closesAtIso: null, url: '' };
      continue;
    }
    if (trimmed === 'END:VEVENT') {
      if (current) events.push(current);
      current = null;
      continue;
    }
    if (!current) continue;

    const colonIdx = trimmed.indexOf(':');
    if (colonIdx === -1) continue;
    const keyPart = trimmed.slice(0, colonIdx).toUpperCase();
    const baseKey = keyPart.split(';')[0];
    const value = trimmed
      .slice(colonIdx + 1)
      .replace(/\\n/g, '\n')
      .replace(/\\,/g, ',')
      .replace(/\\;/g, ';')
      .replace(/\\\\/g, '\\')
      .trim();

    if (baseKey === 'SUMMARY') current.title = value;
    else if (baseKey === 'DTSTART') current.opensAtIso = parseIcsDateValue(value);
    else if (baseKey === 'DTEND') current.closesAtIso = parseIcsDateValue(value);
    else if (baseKey === 'URL' || baseKey === 'LOCATION') {
      if (!current.url && /^https?:\/\//i.test(value)) current.url = value;
    } else if (baseKey === 'X-TNV-TYPE' || baseKey === 'X-TYPE') {
      const normalized = value.toLowerCase();
      if (['lesson', 'live_class', 'assignment', 'exam'].includes(normalized)) {
        current.kind = normalized;
      }
    }
  }

  return events;
}
