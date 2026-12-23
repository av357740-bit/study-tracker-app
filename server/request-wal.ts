import fs from 'fs';
import { logSoftServerErr } from './logger';

// Wave 8: Non-blocking batched Write-Ahead Log (replaces per-request fs.appendFileSync on the Node event loop).
export interface BufferedWalWriter {
  enqueue(line: string): void;
  flush(): Promise<void>;
}

export function createBufferedWalWriter(
  dataDir: string,
  walFile: string,
  opts?: { flushIntervalMs?: number; maxBatchSize?: number; maxBufferLines?: number }
): BufferedWalWriter {
  const flushIntervalMs = opts?.flushIntervalMs ?? 1500;
  const maxBatchSize = opts?.maxBatchSize ?? 20;
  const maxBufferLines = opts?.maxBufferLines ?? 2000;

  let buffer: string[] = [];
  let timer: ReturnType<typeof setTimeout> | null = null;
  let dirEnsured = false;
  let flushing: Promise<void> | null = null;

  const scheduleFlush = () => {
    if (timer) return;
    timer = setTimeout(() => {
      timer = null;
      void flush();
    }, flushIntervalMs);
    if (typeof (timer as any).unref === 'function') {
      (timer as any).unref();
    }
  };

  const flush = async (): Promise<void> => {
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
    if (flushing) {
      await flushing;
      if (buffer.length === 0) return;
    }
    if (buffer.length === 0) return;

    const batch = buffer;
    buffer = [];
    const payload = batch.join('\n') + '\n';

    flushing = (async () => {
      try {
        if (!dirEnsured) {
          await fs.promises.mkdir(dataDir, { recursive: true });
          dirEnsured = true;
        }
        await fs.promises.appendFile(walFile, payload, 'utf8');
      } catch (err) {
        logSoftServerErr('wal-flush', err);
      } finally {
        flushing = null;
      }
    })();
    await flushing;
  };

  const enqueue = (line: string): void => {
    if (!line) return;
    if (buffer.length >= maxBufferLines) {
      buffer.shift();
    }
    buffer.push(line);
    if (buffer.length >= maxBatchSize) {
      void flush();
    } else {
      scheduleFlush();
    }
  };

  return { enqueue, flush };
}
