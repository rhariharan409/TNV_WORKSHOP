import test from 'node:test';
import assert from 'node:assert/strict';

import {
  formatLiveSessionError,
  getLiveSessionTimingState,
  isSafeJoinableMeetingUrl,
  normalizeAndValidateMeetingLink,
  validateLiveSessionTimeRange,
} from '../src/lib/liveSessionUtils.ts';

test('normalizeAndValidateMeetingLink supports Google Meet, Zoom, and Teams and rejects invalid/placeholder links', () => {
  // Standard Google Meet
  const meetOk = normalizeAndValidateMeetingLink('https://meet.google.com/abc-defg-hij?authuser=0', 'Google Meet');
  assert.equal(meetOk.valid, true);
  assert.equal(meetOk.normalizedUrl, 'https://meet.google.com/abc-defg-hij');

  // Missing scheme auto-normalized for Google Meet
  const meetNoScheme = normalizeAndValidateMeetingLink('meet.google.com/XYZ-abcd-efg', 'Google Meet');
  assert.equal(meetNoScheme.valid, true);
  assert.equal(meetNoScheme.normalizedUrl, 'https://meet.google.com/xyz-abcd-efg');

  // Workspace custom room
  const meetCustom = normalizeAndValidateMeetingLink('https://meet.google.com/tnv-python-live', 'Google Meet');
  assert.equal(meetCustom.valid, true);

  // Reject sample placeholder
  const meetPlaceholder = normalizeAndValidateMeetingLink('https://meet.google.com/tnv-work-live', 'Google Meet');
  assert.equal(meetPlaceholder.valid, false);

  // Zoom link preserves ?pwd= query string
  const zoomOk = normalizeAndValidateMeetingLink('https://us02web.zoom.us/j/89123456789?pwd=Secret123', 'Zoom');
  assert.equal(zoomOk.valid, true);
  assert.equal(zoomOk.normalizedUrl, 'https://us02web.zoom.us/j/89123456789?pwd=Secret123');

  // Teams link accepted when Microsoft Teams is selected
  const teamsOk = normalizeAndValidateMeetingLink('https://teams.microsoft.com/l/meetup-join/19%3ameeting_abc', 'Microsoft Teams');
  assert.equal(teamsOk.valid, true);

  // Reject wrong host for Google Meet
  const badMeet = normalizeAndValidateMeetingLink('https://zoom.us/j/123456', 'Google Meet');
  assert.equal(badMeet.valid, false);
});

test('validateLiveSessionTimeRange rejects inverted or zero-length ranges', () => {
  assert.equal(validateLiveSessionTimeRange('2026-12-20', '18:00', '19:30').valid, true);
  assert.equal(validateLiveSessionTimeRange('2026-12-20', '18:00', '18:00').valid, false);
  assert.equal(validateLiveSessionTimeRange('2026-12-20', '19:00', '18:00').valid, false);
});

test('getLiveSessionTimingState respects explicit ended_at even before scheduled start', () => {
  const earlyEnded = getLiveSessionTimingState(
    {
      scheduled_date: '2026-12-20',
      start_time: '18:00',
      end_time: '19:30',
      ended_at: '2026-12-20T10:00:00Z',
    },
    new Date(2026, 11, 20, 14, 0, 0)
  );
  assert.equal(earlyEnded.status, 'ended');
  assert.equal(earlyEnded.canJoin, false);

  const liveWindow = getLiveSessionTimingState(
    {
      scheduled_date: '2026-12-20',
      start_time: '18:00',
      end_time: '19:30',
    },
    new Date(2026, 11, 20, 17, 55, 0) // 5 min before start -> unlocked
  );
  assert.equal(liveWindow.status, 'live');
  assert.equal(liveWindow.canJoin, true);

  const upcomingWindow = getLiveSessionTimingState(
    {
      scheduled_date: '2026-12-20',
      start_time: '18:00',
      end_time: '19:30',
    },
    new Date(2026, 11, 20, 17, 0, 0)
  );
  assert.equal(upcomingWindow.status, 'upcoming');
  assert.equal(upcomingWindow.canJoin, false);
});

test('isSafeJoinableMeetingUrl and formatLiveSessionError guard join links and translate DB codes', () => {
  assert.equal(isSafeJoinableMeetingUrl('https://meet.google.com/abc-defg-hij'), true);
  assert.equal(isSafeJoinableMeetingUrl('https://meet.google.com/tnv-work-live'), false);
  assert.equal(isSafeJoinableMeetingUrl('javascript:alert(1)'), false);
  assert.equal(isSafeJoinableMeetingUrl(''), false);

  assert.match(
    formatLiveSessionError({ code: '42501', message: 'new row violates row-level security policy' }),
    /Permission denied/i
  );
  assert.match(
    formatLiveSessionError({ code: '42P01', message: 'relation "public.enrollments" does not exist' }),
    /20240101000029_fix_live_sessions_rls_and_rpcs\.sql/
  );
  assert.match(
    formatLiveSessionError({ code: '22P02', message: 'invalid input value for enum notification_type: "live_session"' }),
    /20240101000029_fix_live_sessions_rls_and_rpcs\.sql/
  );
});
