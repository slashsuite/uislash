/**
 * Runs `step` on each item, one after the other: each starts only once the one before it has
 * settled, and the first rejection rejects the whole call and skips the steps after it. For steps
 * whose order matters (key presses, clicks, captures that share a port), where `Promise.all` would
 * start them all at once.
 */
export function inOrder<T>(
  items: readonly T[],
  step: (item: T, index: number) => Promise<unknown>,
): Promise<void> {
  return items.reduce<Promise<void>>(
    (previous, item, index) =>
      previous.then(async () => {
        await step(item, index);
      }),
    Promise.resolve(),
  );
}
