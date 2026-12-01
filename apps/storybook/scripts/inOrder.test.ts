import { describe, expect, it } from "vitest";
import { inOrder } from "./inOrder.js";

describe("inOrder", () => {
  it("starts each step only once the one before it has settled, with its index", async () => {
    const log: string[] = [];
    await inOrder(["a", "b", "c"], async (item, index) => {
      log.push(`start:${item}${index}`);
      await Promise.resolve();
      log.push(`end:${item}`);
    });
    expect(log).toEqual(["start:a0", "end:a", "start:b1", "end:b", "start:c2", "end:c"]);
  });

  it("rejects when a step rejects, and runs no step after it", async () => {
    const ran: string[] = [];
    const steps = [
      async () => {
        ran.push("a");
      },
      async () => {
        throw new Error("b failed");
      },
      async () => {
        ran.push("c");
      },
    ];
    await expect(inOrder(steps, async (step) => step())).rejects.toThrow("b failed");
    expect(ran).toEqual(["a"]);
  });
});
