import { expect, it } from "vitest";
import { getTickIntervalMs, GRID_SIZE, INITIAL_LENGTH } from "@/lib/pytong/config";

it.each([[0, 155], [1, 152], [10, 138], [40, 112], [100, 94]])(
  "%i jabłek daje interwał %i ms", (apples, ms) => {
    expect(getTickIntervalMs(apples)).toBe(ms);
  },
);

it("interwał jest całkowity, nie rośnie i nie spada poniżej 70 ms", () => {
  let previous = Infinity;
  for (let i = 0; i <= GRID_SIZE ** 2 - INITIAL_LENGTH; i++) {
    const interval = getTickIntervalMs(i);
    expect(Number.isInteger(interval)).toBe(true);
    expect(interval).toBeGreaterThanOrEqual(70);
    expect(interval).toBeLessThanOrEqual(previous);
    previous = interval;
  }
});