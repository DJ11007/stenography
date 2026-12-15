// Student names are stored as typed ("vishal meena", "LOKESH KUMAR"); public lists show them in Title Case
// ("Vishal Meena"). Only the display changes. Hindi names are left as they are.
export function displayName(name: string): string {
  return name.trim().replace(/\s+/g, " ").toLowerCase().replace(/(^|[\s.'-])(\p{Ll})/gu, (_, before: string, letter: string) => before + letter.toUpperCase());
}
