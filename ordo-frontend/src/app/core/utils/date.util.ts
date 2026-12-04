/**
 * Calendar-date helpers. `Date.prototype.toISOString()` converts to UTC first,
 * so for anyone west of Greenwich `new Date().toISOString().split('T')[0]`
 * returns yesterday for most of the evening. These build the string from local
 * parts instead, which is what a due date actually means to the user.
 */

export function toIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Parses `YYYY-MM-DD` as a local date, never shifting the day. */
export function fromIsoDate(value: string): Date {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year ?? 1970, (month ?? 1) - 1, day ?? 1);
}

export function formatIsoDate(
  value: string,
  options: Intl.DateTimeFormatOptions = {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  },
): string {
  return fromIsoDate(value).toLocaleDateString('pt-BR', options);
}

export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
  );
}
