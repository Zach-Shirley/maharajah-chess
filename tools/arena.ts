// The computer against itself from any army. node arena.js <fen board part> <games> <levelMaharajah> <levelArmy> [depth|level] [seed]
import os from "node:os";
import { createEngine } from "../src/engine";
import { maharajahChess } from "../src/variant/maharajah";
import { chooseBotMove, type BotLevel } from "../src/bot";
os.setPriority(19);
// "level" plays each level as it is, with a quarter of the clock for the two that use one.
const LIMIT: Record<string, number> = { easy: 1e9, casual: 1e9, medium: 1e9, hard: 300, expert: 800 };
const [army, games = "20", a = "medium", b = a, depth = "3", seed = "1"] = process.argv.slice(2);
const rng = (s: number) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const engine = createEngine<any>(maharajahChess), why: Record<string, number> = {}, len: number[] = [], left: number[] = [];
const back = army.split("/")[0], rights = (back.endsWith("r") ? "k" : "") + (back.startsWith("r") ? "q" : "");
const fen = `${army}/8/8/8/8/8/4K3 w ${rights || "-"} - 0 1`;
for (let g = 0; g < +games; g++) {
  const random = rng(+seed * 1000 + g); let s = engine.fromFen(fen);
  while (s.status.phase === "playing" && s.ply < 300) {
    const moves = engine.legalMoves(s);
    // The first two moves each are loose, so every game is different.
    s = engine.apply(s, s.ply < 4 ? moves[Math.floor(random() * moves.length)].id : chooseBotMove(engine, s, (s.currentPlayer === "white" ? a : b) as BotLevel, { random, ...(depth === "clock" ? {} : depth === "level" ? { timeLimitMs: LIMIT[s.currentPlayer === "white" ? a : b] } : { timeLimitMs: 1e9, maxDepth: +depth }) })!);
  }
  const st: any = s.status, r = st.phase === "won" ? (st.winner === "white" ? "maharajah" : "army") : st.reason ?? "too long"; why[r] = (why[r] ?? 0) + 1; len.push(Math.ceil(s.ply / 2)); left.push(s.board.flat().filter((p) => p?.player === "black").length);
}
const q = (l: number[], p: number) => [...l].sort((x, y) => x - y)[Math.floor((l.length - 1) * p)];
console.log(JSON.stringify({ army, a, b, depth, games: +games, why, moves: [q(len, .1), q(len, .5), q(len, .9)], armyLeft: q(left, .5) }));
