import { describe, expect, it } from "vitest";
import { phase } from "./visual-timing.js";

const clock = (times: number[]) => {
  const lines: string[] = [];
  return { lines, log: (line: string) => lines.push(line), now: () => times.shift() ?? 0 };
};

describe("phase", () => {
  it("logs the slug, phase and whole seconds, and returns the result", async () => {
    const c = clock([1_000, 3_600]);
    await expect(phase("forms", "send", () => Promise.resolve(7), c)).resolves.toBe(7);
    expect(c.lines).toEqual(["forms: send 3s"]);
  });

  it("logs a failed phase, then rethrows its error", async () => {
    const c = clock([0, 12_400]);
    const boom = new Error("boom");
    await expect(phase("overview", "server", () => Promise.reject(boom), c)).rejects.toBe(boom);
    expect(c.lines).toEqual(["overview: server 12s"]);
  });

  it("times a capture that throws synchronously", async () => {
    const c = clock([0, 500]);
    await expect(
      phase(
        "data",
        "capture",
        () => {
          throw new Error("no shots");
        },
        c,
      ),
    ).rejects.toThrow("no shots");
    expect(c.lines).toEqual(["data: capture 1s"]);
  });
});
