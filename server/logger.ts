// Clean modular server logger, soft-error tracker & secret masking utilities (Wave 8)

export interface SoftErrorEntry {
  t: number;
  s: string;
  m: string;
}

let softErrCount = 0;
const softErrors: SoftErrorEntry[] = [];

export function logSoftServerErr(scope: string, err: unknown): void {
  softErrCount += 1;
  const msg = err instanceof Error ? err.message.slice(0, 140) : String(err || '').slice(0, 140);
  if (softErrors.length >= 25) softErrors.shift();
  softErrors.push({ t: Date.now(), s: scope, m: msg });
  if (process.env.ST_DEBUG_ERRORS === '1') {
    console.debug(`[AI Study Tracker][${scope}]`, msg);
  }
}

export function getServerSoftErrStats(): { count: number; recent: SoftErrorEntry[] } {
  return { count: softErrCount, recent: [...softErrors] };
}

export function maskSecret(val: unknown, visibleChars = 4): string {
  if (!val || typeof val !== 'string') return '';
  if (val.length <= visibleChars * 2) return '****';
  return val.slice(0, visibleChars) + '...' + val.slice(-visibleChars);
}

export function sanitizeString(str: unknown): string {
  if (typeof str !== 'string') return '';
  return str.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '').trim();
}
