/** Birthday typed as digits. Only used to check the age on this phone; never sent or stored. */
export const MIN_AGE = 18;

export type Birthday = { day: string; month: string; year: string };

/** Age in full years, or null while the date is unfinished or impossible. */
export function ageFrom(b: Birthday, today: Date): number | null {
  if (!b.day || !b.month || b.year.length !== 4) return null;
  const [day, month, year] = [Number(b.day), Number(b.month), Number(b.year)];
  const date = new Date(year, month - 1, day);
  if (date.getDate() !== day || date.getMonth() !== month - 1 || year < 1900 || date > today) return null;
  const hadBirthday = today.getMonth() > month - 1 || (today.getMonth() === month - 1 && today.getDate() >= day);
  return today.getFullYear() - year - (hadBirthday ? 0 : 1);
}
