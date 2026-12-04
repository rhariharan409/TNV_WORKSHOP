import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildUpiLink, sanitizePaymentText } from '../src/lib/upiLink.ts';

describe('buildUpiLink', () => {
  it('formats integer and decimal amounts to exactly 2 decimal places', () => {
    const uri1 = buildUpiLink({
      vpa: '9791126662.1@hdfc',
      orgName: 'TAMILNADU VOLUNTEERS',
      amountRupees: 4000,
      note: 'TNV-AB12CD3',
    });
    assert.ok(uri1.includes('&am=4000.00&'), `Expected am=4000.00 in ${uri1}`);

    const uri2 = buildUpiLink({
      vpa: '9791126662.1@hdfc',
      orgName: 'TAMILNADU VOLUNTEERS',
      amountRupees: 299.5,
      note: 'TNV-XY98ZW7',
    });
    assert.ok(uri2.includes('&am=299.50&'), `Expected am=299.50 in ${uri2}`);
  });

  it('encodes spaces cleanly and strips special characters from orgName and tn', () => {
    const uri = buildUpiLink({
      vpa: '9791126662.1@hdfc',
      orgName: 'TAMILNADU VOLUNTEERS (Trust)! @2026',
      amountRupees: 1500,
      note: 'TNV-7A9K2M4$%^&*!@#',
    });

    const parsed = new URL(uri.replace('upi://pay', 'https://upi.local/pay'));
    assert.equal(parsed.searchParams.get('pa'), '9791126662.1@hdfc');
    assert.equal(parsed.searchParams.get('cu'), 'INR');
    assert.equal(parsed.searchParams.get('am'), '1500.00');
    assert.equal(parsed.searchParams.get('pn'), 'TAMILNADU VOLUNTEERS Trust');
    assert.equal(parsed.searchParams.get('tn'), 'TNV-7A9K2M4');
    assert.ok(uri.includes('pn=TAMILNADU%20VOLUNTEERS%20Trust'), `Expected %20 encoding in ${uri}`);
  });

  it('enforces a strict 30-character limit on tn', () => {
    const longNote = 'TNV-1234567890ABCDEFGHIJKLMNOPQRSTUV';
    const uri = buildUpiLink({
      vpa: '9791126662.1@hdfc',
      orgName: 'TAMILNADU VOLUNTEERS',
      amountRupees: 500,
      note: longNote,
    });

    const parsed = new URL(uri.replace('upi://pay', 'https://upi.local/pay'));
    const tn = parsed.searchParams.get('tn') || '';
    assert.ok(tn.length <= 30, `Expected tn <= 30 chars, got ${tn.length}: "${tn}"`);
    assert.equal(tn, 'TNV-1234567890ABCDEFGHIJKLMNOP');
  });

  it('throws when VPA is missing, invalid, or the legacy placeholder', () => {
    assert.throws(
      () =>
        buildUpiLink({
          vpa: '',
          orgName: 'TAMILNADU VOLUNTEERS',
          amountRupees: 4000,
          note: 'TNV-AB12CD3',
        }),
      /VPA/i
    );

    assert.throws(
      () =>
        buildUpiLink({
          vpa: 'not-a-vpa',
          orgName: 'TAMILNADU VOLUNTEERS',
          amountRupees: 4000,
          note: 'TNV-AB12CD3',
        }),
      /VPA/i
    );

    assert.throws(
      () =>
        buildUpiLink({
          vpa: 'tnvworkshop@okhdfcbank',
          orgName: 'TAMILNADU VOLUNTEERS',
          amountRupees: 4000,
          note: 'TNV-AB12CD3',
        }),
      /VPA/i
    );
  });

  it('throws when amount is zero or negative', () => {
    assert.throws(
      () =>
        buildUpiLink({
          vpa: '9791126662.1@hdfc',
          orgName: 'TAMILNADU VOLUNTEERS',
          amountRupees: 0,
          note: 'TNV-AB12CD3',
        }),
      /amount/i
    );
  });

  it('sanitizes control characters and limits text input lengths', () => {
    const cleaned = sanitizePaymentText('  Verified\u0000 in <bank>   statement  ', 20);
    assert.equal(cleaned, 'Verified in bank sta');
  });
});
