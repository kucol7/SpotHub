export const GRID_SIZE = 20;
export const INITIAL_LENGTH = 3;
export const POINTS_PER_APPLE = 1;
export const MAX_TICK = 25000;
export const MAX_TURNS = 10000;

export function getTickIntervalMs(applesEaten: number) {
  return 70 + Math.floor(3400 / (40 + applesEaten));
}