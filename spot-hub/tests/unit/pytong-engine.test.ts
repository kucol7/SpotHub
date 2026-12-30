import { describe, expect, it } from "vitest";
import { MAX_TICK, MAX_TURNS } from "@/lib/pytong/config";
import { createGame, enqueue, minimumTime, replay, step, validTurns, type Dir, type State } from "@/lib/pytong/engine";

it("createGame tworzy niezależne, deterministyczne stany początkowe", () => {
  const game = createGame(42);
  const other = createGame(42);
  expect(game).toEqual(other);
  expect(game.snake).not.toBe(other.snake);
  expect(game).toMatchObject({ size: 16, snake: [136, 135, 134], dir: "R", ticks: 0, apples: 0, elapsed: 0, end: null });
});

it.each([5, 8, 16, 25])("jabłko na wolnym polu planszy %i", size => {
  const game = createGame(7, size);
  expect(game.size).toBe(size);
  expect(game.apple).toBeGreaterThanOrEqual(0);
  expect(game.apple).toBeLessThan(size ** 2);
  expect(game.snake).not.toContain(game.apple);
});

it("enqueue sprawdza ostatni kierunek i mieści tylko dwa skręty", () => {
  const queue: Dir[] = [];
  for (const dir of ["L", "R", "U", "D", "L", "D"] as const) enqueue(queue, "R", dir);
  expect(queue).toEqual(["U", "L"]);
});

describe("step", () => {
  function board(data: Partial<State> = {}): State {
    return { ...createGame(9, 5), apple: 0, ...data };
  }

  it("przesuwa też ogon i nalicza czas", () => {
    const s = board();
    expect(step(s)).toBe(true);
    expect(s).toMatchObject({ snake: [13, 12, 11], ticks: 1, elapsed: 155 });
    step(s, "U");
    expect(s).toMatchObject({ snake: [8, 13, 12], dir: "U", ticks: 2, elapsed: 310 });
  });

  it("nie zmienia stanu przy zawracaniu ani po zakończeniu", () => {
    const s = board();
    expect(step(s, "L")).toBe(false);
    expect(s).toEqual(board());
    s.end = "self";
    expect(step(s)).toBe(false);
    expect(s).toEqual(board({ end: "self" }));
  });

  it("po zjedzeniu rośnie, a przyspieszenie obowiązuje od następnego kroku", () => {
    const s = board({ apple: 13 });
    step(s);
    expect(s).toMatchObject({ snake: [13, 12, 11, 10], apples: 1, elapsed: 155 });
    expect(s.snake).not.toContain(s.apple);
    step(s);
    expect(s.elapsed).toBe(307);
  });

  it.each([["L", 10], ["R", 14], ["U", 2], ["D", 22]] as const)("ściana %s", (dir, head) => {
    const s = board({ dir, snake: [head] });
    step(s);
    expect(s.end).toBe("wall");
  });

  it("wejście w ciało kończy grę", () => {
    const s = board({ snake: [12, 11, 6, 7, 8] });
    step(s, "U");
    expect(s.end).toBe("self");
  });

  it("można wejść na zwalniane pole ogona", () => {
    const s = board({ snake: [12, 11, 6, 7] });
    step(s, "U");
    expect(s).toMatchObject({ end: null, snake: [7, 12, 11, 6] });
  });

  it("ostatnie jabłko kończy grę zwycięstwem", () => {
    const s = board({ size: 2, snake: [2, 0, 1], apple: 3, dir: "D" });
    step(s, "R");
    expect(s).toMatchObject({ end: "win", apple: -1, snake: [3, 2, 0, 1] });
  });
});

describe("validTurns", () => {
  const turns = Array.from({ length: MAX_TURNS }, (_, tick) => ({ tick, dir: tick % 2 ? "U" : "L" }));
  it("uwzględnia obie granice ticków i liczby ruchów", () => {
    expect(validTurns(0, [])).toBe(true);
    expect(validTurns(MAX_TICK, turns)).toBe(true);
    expect(validTurns(MAX_TICK, [...turns, { tick: MAX_TICK, dir: "R" }])).toBe(false);
    expect(validTurns(1, turns.slice(0, 2))).toBe(true);
  });
  it.each([-1, 0.1, NaN, MAX_TICK + 1])("odrzuca finalTick %s", tick => {
    expect(validTurns(tick, [])).toBe(false);
  });
  it.each([[0, 0], [1, 0], [-1, 0], [0, 1.5], [0, 3]])("odrzuca ticki %i i %s", (a, b) => {
    expect(validTurns(2, [{ tick: a, dir: "U" }, { tick: b, dir: "L" }])).toBe(false);
  });
  it.each([null, {}, [null], [{}], [{ tick: 0 }], [{ tick: 0, dir: "X" }], [{ tick: 0, dir: "constructor" }]]
    .map(value => ({ value })))("odrzuca $value", ({ value }) => {
    expect(validTurns(2, value)).toBe(false);
  });
});

describe("replay", () => {
  it("odtwarza aż do ticka końcowego włącznie", () => {
    const result = replay(42, 16, 7, []);
    expect(result).toEqual({ score: 0, apples: 0, length: 3, ticks: 8, duration: 1240, reason: "wall" });
    expect(replay(42, 16, 7, [])).toEqual(result);
  });
  it.each([6, 8])("odrzuca niewłaściwy koniec %i", tick => {
    expect(replay(42, 16, tick, [])).toBeNull();
  });
  it("odrzuca zawracanie i ruchy poza zapisem", () => {
    expect(replay(42, 16, 7, [{ tick: 0, dir: "L" }])).toBeNull();
    expect(replay(42, 16, 7, [{ tick: 8, dir: "U" }])).toBeNull();
  });
});

it.each([[0, 0], [500, 0], [1000, 280], [1001, 281], [10000, 8200]])("minimumTime(%i)", (ms, expected) => {
  expect(minimumTime(ms)).toBe(expected);
});