import type { Level } from "./levels";

export type Direction = "Up" | "Down" | "Left" | "Right";
export type State = { x: number; y: number; facing: Direction; steps: number; key: boolean; stars: string[]; won: boolean; event: string };
const delta: Record<Direction, [number, number]> = { Up: [0, -1], Down: [0, 1], Left: [-1, 0], Right: [1, 0] };
export const position = (x: number, y: number) => `${x},${y}`;
export function initialState(level: Level): State {
  for (let y = 0; y < level.map.length; y++) {
    const x = level.map[y].indexOf("S");
    if (x >= 0) return { x, y, facing: "Right", steps: 0, key: false, stars: [], won: false, event: "Sẵn sàng" };
  }
  throw new Error("Bản đồ chưa có điểm bắt đầu.");
}
export const totalStars = (level: Level) => level.map.join("").split("*").length - 1;
export function isWall(level: Level, state: State, direction: Direction): boolean {
  const [dx, dy] = delta[direction];
  const tile = level.map[state.y + dy]?.[state.x + dx];
  return !tile || tile === "#" || (tile === "D" && !state.key);
}
export function move(level: Level, state: State, direction: Direction): State {
  if (state.steps >= level.maxSteps) throw new Error(`Vượt giới hạn ${level.maxSteps} bước của màn.`);
  if (isWall(level, state, direction)) throw new Error(`Robot va vào tường hoặc cửa khóa ở bước ${state.steps + 1}.`);
  const [dx, dy] = delta[direction];
  const next: State = { ...state, x: state.x + dx, y: state.y + dy, facing: direction, steps: state.steps + 1, stars: [...state.stars], event: "Di chuyển" };
  const tile = level.map[next.y][next.x];
  if (tile === "K" && !next.key) { next.key = true; next.event = "Nhặt chìa khóa!"; }
  if (tile === "*" && !next.stars.includes(position(next.x, next.y))) { next.stars.push(position(next.x, next.y)); next.event = "Thu thập ngôi sao!"; }
  if (tile === "D") next.event = "Mở cửa!";
  const needsKey = level.map.some(row => row.includes("K"));
  next.won = tile === "G" && next.stars.length === totalStars(level) && (!needsKey || next.key);
  if (tile === "G") next.event = next.won ? "Thoát mê cung thành công!" : "Cần thu thập đủ vật phẩm trước khi thoát.";
  return next;
}

// BFS includes inventory in its state, so the reference also includes mandatory items.
export function shortestRoute(level: Level): Direction[] {
  const start = initialState(level);
  const queue: { state: State; route: Direction[] }[] = [{ state: start, route: [] }];
  const key = (s: State) => `${s.x},${s.y}|${s.key}|${[...s.stars].sort().join(";")}`;
  const seen = new Set([key(start)]);
  for (let i = 0; i < queue.length; i++) {
    const { state, route } = queue[i];
    for (const direction of Object.keys(delta) as Direction[]) {
      if (isWall(level, state, direction) || state.steps >= level.maxSteps) continue;
      const next = move(level, state, direction);
      if (next.won) return [...route, direction];
      if (!seen.has(key(next))) { seen.add(key(next)); queue.push({ state: next, route: [...route, direction] }); }
    }
  }
  throw new Error(`Level ${level.id} không có đường thắng.`);
}
const references = new Map<number, number>();
export function referenceSteps(level: Level) {
  if (!references.has(level.id)) references.set(level.id, shortestRoute(level).length);
  return references.get(level.id)!;
}
export function rating(level: Level, state: State) {
  if (!state.won) return 0;
  const optimal = referenceSteps(level);
  return state.steps <= optimal ? 3 : state.steps <= Math.ceil(optimal * 1.5) ? 2 : 1;
}
