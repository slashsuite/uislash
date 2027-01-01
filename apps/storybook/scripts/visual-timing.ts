/**
 * Per-phase timing for the visual upload: one `<slug>: <phase> <n>s` line when a phase settles,
 * so capture, send and the server's wait can be told apart in the CI log.
 */
import { log as toolsLog } from "./visual-tools.js";

export type Phase = "capture" | "send" | "server" | "reuse";

interface Clock {
  log: (message: string) => void;
  now: () => number;
}

/** Runs `fn`, then logs how long it took in whole seconds, whether it resolved or threw. */
export async function phase<T>(
  slug: string,
  name: Phase,
  fn: () => Promise<T> | T,
  { log, now }: Clock = { log: toolsLog, now: Date.now },
): Promise<T> {
  const started = now();
  try {
    return await fn();
  } finally {
    log(`${slug}: ${name} ${Math.round((now() - started) / 1000)}s`);
  }
}
