// lib/fakeEmail.ts
// Spots obviously made-up emails (example123@gmail.com, test@gmail.com, anything@example.com) on the
// guest forms. Shared by client and server. Deliberately narrow, so a real address is not refused:
// the name must be exactly one of these words, alone or followed by 1, 12, 123... or a repeated digit
// (test123, test000; not test1987), and only at the big public mail providers.
const RESERVED_DOMAIN = /(^|\.)(example\.(com|net|org)|example|test|invalid)$/;

const PUBLIC_MAIL =
  /^(gmail|googlemail|yahoo|ymail|hotmail|outlook|live|icloud|aol|proton|protonmail|mail|email|test)\.(com|me|co\.uk|com\.ng)$/;

const FAKE_NAME =
  /^(example|sample|test|testing|tester|demo|dummy|fake|fakeemail|noemail|none|email|myemail|youremail|yourname|name|user|username|abc|asdf|qwerty)(\d*)$/;

const isFillerDigits = (d: string) => "1234567890".startsWith(d) || /^(\d)\1*$/.test(d);

export function isFakeEmail(email: string): boolean {
  const [name, domain] = email.trim().toLowerCase().split("@");
  if (!name || !domain) return false; // not an email at all: the format check handles it
  if (RESERVED_DOMAIN.test(domain)) return true;
  if (!PUBLIC_MAIL.test(domain)) return false;
  // "example.123" and "test+1" are the same made-up names.
  const match = FAKE_NAME.exec(name.split("+")[0].replace(/[._-]/g, ""));
  return !!match && isFillerDigits(match[2]);
}

export const FAKE_EMAIL_MESSAGE = {
  booking: "Please use your own email, your confirmation is sent there.",
  walkin: "Please use your own email, any reward is sent there.",
  wifi: "Please use your own email address.",
};
