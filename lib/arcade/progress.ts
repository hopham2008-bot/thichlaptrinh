export type RecordEntry = { levelId: number; bestSteps: number; stars: number };
export type ArcadeProgress = RecordEntry[];
export const xpFor = (entry: RecordEntry) => 100 + (entry.stars === 3 ? 50 : entry.stars === 2 ? 25 : 0);
export const totalXP = (progress: ArcadeProgress) => progress.reduce((sum, entry) => sum + xpFor(entry), 0);
export const isUnlocked = (progress: ArcadeProgress, levelId: number) => levelId === 1 || progress.some(entry => entry.levelId === levelId - 1);
export function badges(progress: ArcadeProgress) {
  return [
    { name: "First Escape", earned: progress.some(p => p.levelId === 1), description: "Hoàn thành màn đầu" },
    { name: "Loop Master", earned: progress.some(p => p.levelId === 2 && p.stars === 3), description: "3 sao màn Straight Path" },
    { name: "Maze Explorer", earned: progress.length >= 7, description: "Hoàn thành 7 màn" },
    { name: "Algorithm Genius", earned: progress.some(p => p.levelId === 8 && p.stars === 3), description: "Đường tối ưu màn 8" },
    { name: "Final Escape", earned: progress.some(p => p.levelId === 10), description: "Hoàn thành thử thách cuối" },
  ];
}

// Replaceable API adapter: user identity comes from the authenticated server.
export const progressStore = {
  async read(signal?: AbortSignal): Promise<ArcadeProgress> {
    const response = await fetch("/api/arcade", { signal, cache: "no-store" });
    const data = await response.json() as { progress: ArcadeProgress; error?: string };
    if (!response.ok) throw new Error(data.error || "Chưa tải được tiến độ.");
    return data.progress;
  },
  async save(levelId: number, code: string): Promise<ArcadeProgress> {
    const response = await fetch("/api/arcade", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ levelId, code }), signal: AbortSignal.timeout(15000) });
    const data = await response.json() as { progress: ArcadeProgress; error?: string };
    if (!response.ok) throw new Error(data.error || "Chưa lưu được tiến độ.");
    return data.progress;
  },
};
