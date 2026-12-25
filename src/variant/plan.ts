// The army's published winning plan for the classic game (Wikipedia, "Maharajah and the Sepoys").
// proveClassic() tries every reply the Maharajah has at every step. Used by the tests.
import type { Engine, GameState } from "../engine";
import { newGame } from "./maharajah";

export const PLAN = "d7d5 b8c6 d8d6 e7e5 g8f6 a7a5 a8a6 a6b6 c8g4 e5e4 d6e5 f8e7 e8g8 b6b2 f8a8 a8a6 a6b6 b6b3 h7h5 g7g5 f6h7 e5d4".split(" ");

export function proveClassic(engine: Engine) {
  const report = { replies: 0, piecesLost: 0, mates: 0, failures: [] as string[], longest: 0 };
  let live = [newGame(engine, "classic") as GameState];
  for (let turn = 0; live.length && turn < PLAN.length + 4; turn += 1) {
    const next = new Map<string, GameState>();
    for (const state of live) for (const reply of engine.legalMoves(state)) {
      report.replies += 1;
      report.piecesLost += reply.captures.length;
      const after = engine.apply(state, reply.id);
      if (after.status.phase !== "playing") { report.failures.push(`${turn + 1} ${reply.id} ${after.status.phase}`); continue; }
      const moves = engine.legalMoves(after);
      // After the plan's last move there is a mate at once, or one rook move first.
      const mate = turn < PLAN.length ? null : moves.find((move) => engine.apply(after, move.id).status.phase === "won");
      if (mate) { report.mates += 1; report.longest = turn + 1; continue; }
      const id = PLAN[turn] ?? "b2b1";
      if (!moves.some((move) => move.id === id)) { report.failures.push(`${turn + 1} ${id} not legal after ${reply.id}`); continue; }
      const played = engine.apply(after, id);
      if (played.status.phase === "won") report.mates += 1;
      else if (played.status.phase === "draw") report.failures.push(`${turn + 1} ${id} draws`);
      else next.set(engine.std.positionKey(played), { ...played, positionCounts: {}, moveLog: [] });
    }
    live = [...next.values()];
  }
  if (live.length) report.failures.push("unfinished");
  return report;
}
