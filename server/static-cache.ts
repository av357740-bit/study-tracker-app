import fs from 'fs';
import path from 'path';
import { logSoftServerErr } from './logger';

// Wave 8: In-memory static asset resolver & TTL cache to eliminate hot-path fs.existsSync / fs.readFileSync storms.
const resolvedPathCache = new Map<string, string | null>();
const textFileCache = new Map<string, { content: string; mtimeMs: number; checkedAt: number }>();
const STAT_TTL_MS = 10_000;

export function resolveStaticCandidate(candidateNames: string[], cacheKey?: string): string | null {
  const key = cacheKey || candidateNames.join('|');
  if (resolvedPathCache.has(key)) {
    return resolvedPathCache.get(key) ?? null;
  }
  const cwd = process.cwd();
  let found: string | null = null;
  for (const name of candidateNames) {
    const safeName = path.basename(name);
    const pPub = path.join(cwd, 'public', safeName);
    const pDist = path.join(cwd, 'dist', safeName);
    const pRoot = path.join(cwd, safeName);
    if (fs.existsSync(pPub)) { found = pPub; break; }
    if (fs.existsSync(pDist)) { found = pDist; break; }
    if (fs.existsSync(pRoot)) { found = pRoot; break; }
  }
  // Only cache hits permanently (in dev/cold-boot a missing file might appear after Vite builds)
  if (found) {
    resolvedPathCache.set(key, found);
  }
  return found;
}

export function clearStaticCache(): void {
  resolvedPathCache.clear();
  textFileCache.clear();
}

export async function readTextAssetCached(filePath: string): Promise<string | null> {
  if (!filePath) return null;
  const now = Date.now();
  const cached = textFileCache.get(filePath);
  if (cached && now - cached.checkedAt < STAT_TTL_MS) {
    return cached.content;
  }
  try {
    const stat = await fs.promises.stat(filePath);
    if (cached && cached.mtimeMs === stat.mtimeMs) {
      cached.checkedAt = now;
      return cached.content;
    }
    const content = await fs.promises.readFile(filePath, 'utf8');
    textFileCache.set(filePath, { content, mtimeMs: stat.mtimeMs, checkedAt: now });
    return content;
  } catch (err) {
    logSoftServerErr('static-cache', err);
    return cached ? cached.content : null;
  }
}
