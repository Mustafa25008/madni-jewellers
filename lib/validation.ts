export const emailPattern = String.raw`(?=.{1,64}@)(?!\.)(?!.*\.\.)[a-zA-Z0-9.!#$%&'*+\/=?^_\{\}\|~\x60\-]+(?<!\.)@(?:[a-zA-Z0-9](?:[a-zA-Z0-9\-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,63}`;
export const mobilePattern = String.raw`(?:0|\+92|92)[ \-]?3(?:[ \-]?[0-9]){9}`;
export const namePattern = String.raw`\p{L}[\p{L}\p{M} .’'\-]{1,99}`;

export function validBankNumber(input: string) {
  const account = input.replace(/[ -]/g, "").toUpperCase();
  if (/^\d{6,24}$/.test(account)) return true;
  if (!/^PK\d{2}[A-Z]{4}[A-Z0-9]{16}$/.test(account)) return false;
  const digits = (account.slice(4) + account.slice(0, 4)).replace(
    /[A-Z]/g,
    (c) => String(c.charCodeAt(0) - 55),
  );
  return BigInt(digits) % BigInt(97) === BigInt(1);
}
export const staffLoginPattern = `(?:[A-Za-z0-9][A-Za-z0-9._\\-]{1,30}[A-Za-z0-9]|${emailPattern})`;
export const staffLoginHint = "Use an email or 3–32 letters, digits, dots, underscores or hyphens. Start and end with a letter or digit.";
