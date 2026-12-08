const TZ = 'Asia/Ho_Chi_Minh'; // Chirpy renders in this zone (_config.yml `timezone`)
const parts = (d: Date) =>
  Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' })
    .formatToParts(d).map((p) => [p.type, p.value])) as Record<'year' | 'month' | 'day', string>;

/** `YYYY-MM-DD` in Asia/Ho_Chi_Minh, independent of the machine's timezone. */
export const formatDate = (d: Date): string => { const p = parts(d); return `${p.year}-${p.month}-${p.day}`; };
export const yearOf = (d: Date): number => Number(parts(d).year);
/** `MM-DD` in Asia/Ho_Chi_Minh. */
export const monthDay = (d: Date): string => formatDate(d).slice(5);
