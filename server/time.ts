// Clean modular IST timezone & date utilities (Wave 8)

export const TIMEZONE_IST = 'Asia/Kolkata';

export function getIstDateStr(offsetDays = 0): string {
  const d = new Date(Date.now() + offsetDays * 86400000 + 5.5 * 3600000);
  return d.toISOString().slice(0, 10);
}

export function getIstTimeStr(): string {
  return new Date().toLocaleTimeString('en-IN', { timeZone: TIMEZONE_IST, hour12: false });
}

export function getIstDateTimeStr(): string {
  return new Date().toLocaleString('en-IN', { timeZone: TIMEZONE_IST, dateStyle: 'medium', timeStyle: 'short' });
}
