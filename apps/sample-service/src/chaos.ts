/** Chaos helpers used to simulate bad canary releases (500s / latency spikes). */

export interface ChaosSettings {
  forceErrors: number;
  forcedLatencyMs: number;
}

/** Deterministic decision function — unit tested with injected random values. */
export function shouldFail(forceErrors: number, random: number): boolean {
  if (forceErrors <= 0) return false;
  return random < forceErrors;
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

export async function applyForcedLatency(ms: number): Promise<void> {
  if (ms > 0) await sleep(ms);
}
