import test from 'node:test';
import assert from 'node:assert/strict';

import {
  formatUserFriendlyError,
  isAuthExpiredError,
  isSessionExpiringSoon,
  isTransientOrNonAuthError,
  shouldClearUserOnAuthEvent,
} from '../src/lib/authSession.ts';

test('isSessionExpiringSoon detects expired and near-expiry tokens', () => {
  const now = 1_700_000_000_000;
  // Expires in 30 seconds -> within 60s buffer -> true
  assert.equal(isSessionExpiringSoon({ expires_at: 1_700_000_030 }, now, 60), true);
  // Already expired 10 seconds ago -> true
  assert.equal(isSessionExpiringSoon({ expires_at: 1_699_999_990 }, now, 60), true);
  // Expires in 120 seconds -> outside 60s buffer -> false
  assert.equal(isSessionExpiringSoon({ expires_at: 1_700_000_120 }, now, 60), false);
  // Missing expires_at -> false
  assert.equal(isSessionExpiringSoon({ expires_at: null }, now, 60), false);
  assert.equal(isSessionExpiringSoon(null, now, 60), false);
});

test('shouldClearUserOnAuthEvent only clears on explicit SIGNED_OUT or USER_DELETED', () => {
  assert.equal(shouldClearUserOnAuthEvent('SIGNED_OUT', false), true);
  assert.equal(shouldClearUserOnAuthEvent('USER_DELETED', false), true);
  // Transient null sessions during INITIAL_SESSION or TOKEN_REFRESHED must NOT log out
  assert.equal(shouldClearUserOnAuthEvent('INITIAL_SESSION', false), false);
  assert.equal(shouldClearUserOnAuthEvent('TOKEN_REFRESHED', false), false);
  assert.equal(shouldClearUserOnAuthEvent('SIGNED_IN', true), false);
});

test('isAuthExpiredError distinguishes 401/JWT expiry from 403/500/network errors', () => {
  assert.equal(isAuthExpiredError({ status: 401, message: 'Unauthorized' }), true);
  assert.equal(isAuthExpiredError({ context: { status: 401 }, message: 'Edge failed' }), true);
  assert.equal(isAuthExpiredError(new Error('JWT expired')), true);

  assert.equal(isAuthExpiredError({ status: 403, message: 'Forbidden' }), false);
  assert.equal(isAuthExpiredError({ status: 500, message: 'Internal Server Error' }), false);
  assert.equal(isAuthExpiredError(new Error('Failed to fetch')), false);

  assert.equal(isTransientOrNonAuthError({ status: 403, message: 'Forbidden' }), true);
  assert.equal(isTransientOrNonAuthError(new Error('Network timeout')), true);
  assert.equal(isTransientOrNonAuthError({ status: 401, message: 'Unauthorized' }), false);
});

test('formatUserFriendlyError extracts clean text from Errors, objects, and JSON payloads', () => {
  assert.equal(formatUserFriendlyError(new Error('Permission denied')), 'Permission denied');
  assert.equal(
    formatUserFriendlyError('{"error":"SMTP authentication failed"}'),
    'SMTP authentication failed'
  );
  assert.equal(
    formatUserFriendlyError({ message: 'FunctionsHttpError: Rate limit exceeded' }),
    'Rate limit exceeded'
  );
  assert.equal(formatUserFriendlyError(null, 'Custom fallback'), 'Custom fallback');
});
