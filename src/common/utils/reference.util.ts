/**
 * Generates a reference code for OTP operations.
 * Format: OTP-XXXXXX (alphanumeric)
 */
export function generateOtpReferenceCode(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const length = 6;
  let result = '';

  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }

  return `${result}`;
  //return "abcdef"
}
