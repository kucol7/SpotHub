import { getTickIntervalMs, GRID_SIZE, INITIAL_LENGTH, MAX_TICK, MAX_TURNS, POINTS_PER_APPLE } from "./config";

const vectors = { U: [0,-1], D: [0,1], L: [-1,0], R: [1,0] } as const;
export type Dir = keyof typeof vectors;
export type Turn = { tick: number; dir: Dir };
export type State = {
  size: number;
  seed: number;
  snake: number[];
  apple: number;
  dir: Dir;
  ticks: number;
  apples: number;
  elapsed: number;
  end: "wall" | "self" | "win" | null;
};

function spawn(s: State) {
  const occupied = new Set(s.snake);
  const free = s.size * s.size - occupied.size;
  if (!free) {
    s.end = "win";
    return -1;
  }
  s.seed = (s.seed + 0x6d2b79f5) >>> 0;
  let t = Math.imul(s.seed ^ (s.seed >>> 15), s.seed | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  let index = ((t ^ (t >>> 14)) >>> 0) % free;
  for (let cell = 0; ; cell++) {
    if (!occupied.has(cell) && index-- === 0) return cell;
  }
}

export function createGame(seed: number, size = GRID_SIZE): State {
  const center = Math.floor(size / 2) * (size + 1);
  const snake = Array.from({ length: INITIAL_LENGTH }, (_, i) => center - i);
  const s: State = { seed, size, snake, apple: -1, dir: "R", ticks: 0, apples: 0, elapsed: 0, end: null };
  s.apple = spawn(s);
  return s;
}

function legal(from: Dir, to: Dir) {
  return vectors[from][0] !== 0 ? vectors[to][0] === 0 : vectors[to][1] === 0;
}

export function enqueue(queue: Dir[], current: Dir, next: Dir) {
  if (queue.length < 2 && legal(queue.at(-1) ?? current, next)) queue.push(next);
}

export function step(s: State, turn?: Dir) {
  if (s.end || (turn && !legal(s.dir, turn))) return false;
  if (turn) s.dir = turn;
  s.elapsed += getTickIntervalMs(s.apples);
  s.ticks++;
  const [dx,dy] = vectors[s.dir];
  const x = s.snake[0] % s.size + dx;
  const y = Math.floor(s.snake[0] / s.size) + dy;
  const cell = y * s.size + x;
  const eating = cell === s.apple;
  const hit = s.snake.indexOf(cell);
  if (x < 0 || y < 0 || x >= s.size || y >= s.size) s.end = "wall";
  else if (hit !== -1 && (eating || hit < s.snake.length - 1)) s.end = "self";
  else {
    s.snake.unshift(cell);
    if (!eating) s.snake.pop();
    else {
      s.apples++;
      s.apple = spawn(s);
    }
  }
  return true;
}

export function validTurns(finalTick: number, turns: unknown): turns is Turn[] {
  if (!Number.isInteger(finalTick) || finalTick < 0 || finalTick > MAX_TICK || !Array.isArray(turns) || turns.length > MAX_TURNS) return false;
  let last = -1;
  for (const move of turns) {
    if (!Number.isInteger(move?.tick) || move.tick <= last || move.tick > finalTick ||
      typeof move.dir !== "string" || !Object.hasOwn(vectors, move.dir)) return false;
    last = move.tick;
  }
  return true;
}

export function replay(seed: number, size: number, finalTick: number, turns: Turn[]) {
  if (!validTurns(finalTick, turns)) return null;
  const s = createGame(seed, size);
  let i = 0;
  for (let tick = 0; tick <= finalTick; tick++) {
    const dir = turns[i]?.tick === tick ? turns[i++].dir : undefined;
    if (!step(s, dir)) return null;
  }
  const score = s.apples * POINTS_PER_APPLE;
  if (!s.end || score > size * size - INITIAL_LENGTH) return null;
  return { score, apples: s.apples, length: s.snake.length, ticks: s.ticks, duration: s.elapsed, reason: s.end };
}

export function minimumTime(duration: number) {
  return Math.max(0, Math.ceil(duration * 88 / 100) - 600);
}