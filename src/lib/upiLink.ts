/**
 * Pure, deterministic UPI deep link builder & text sanitizer.
 * Note: For live student checkouts, the server RPC `create_payment_intent` builds
 * and returns the authoritative `upi_link` directly from the DB course price.
 */

export interface BuildUpiLinkInput {
  vpa: string;
  orgName?: string;
  amountRupees: number;
  note: string;
}

const MAX_TN_LENGTH = 30;

/**
 * Strips control characters, collapses excessive whitespace, and enforces max length.
 */
export function sanitizePaymentText(value: string | null | undefined, maxLength = 200): string {
  return String(value ?? '')
    .replace(/[\u0000-\u001F\u007F<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

/**
 * Builds an NPCI-compliant UPI payment URI:
 * upi://pay?pa={VPA}&pn={encoded orgName}&am={amount.toFixed(2)}&cu=INR&tn={encoded note}
 *
 * - Missing or placeholder VPA throws.
 * - Org name is sanitized to letters and spaces only.
 * - `am` is formatted strictly to 2 decimal places.
 * - `tn` is stripped of special characters and capped at 30 characters.
 */
export function buildUpiLink({
  vpa,
  orgName,
  amountRupees,
  note,
}: BuildUpiLinkInput): string {
  const cleanVpa = sanitizePaymentText(vpa, 100);
  if (!cleanVpa || !cleanVpa.includes('@') || cleanVpa.toLowerCase() === 'tnvworkshop@okhdfcbank') {
    throw new Error('Official UPI VPA is missing or invalid.');
  }

  if (!Number.isFinite(amountRupees) || amountRupees <= 0) {
    throw new Error('Payment amount must be a positive number.');
  }

  // Org name: letters and spaces only
  const cleanOrg =
    String(orgName ?? '')
      .replace(/[^a-zA-Z ]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim() || 'TAMILNADU VOLUNTEERS';

  // Note: alphanumeric, hyphen, and spaces only; max 30 chars
  const cleanNote = String(note ?? '')
    .replace(/[^a-zA-Z0-9 -]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_TN_LENGTH);

  if (!cleanNote) {
    throw new Error('Payment reference note is required.');
  }

  const formattedAmount = amountRupees.toFixed(2);
  return (
    `upi://pay?pa=${cleanVpa}` +
    `&pn=${encodeURIComponent(cleanOrg)}` +
    `&am=${formattedAmount}` +
    `&cu=INR` +
    `&tn=${encodeURIComponent(cleanNote)}`
  );
}
