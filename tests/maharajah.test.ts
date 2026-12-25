import { describe, expect, it } from "vitest";
import { chooseBotMove } from "../src/bot";
import { createEngine, type GameState } from "../src/engine";
import { explainEnd } from "../src/explain";
import { SETUPS, countArmy, maharajahChess, newGame, safeSquares, type SetupId } from "../src/variant/maharajah";
import { proveClassic } from "../src/variant/plan";
import { Referee } from "./referee";

const engine = createEngine(maharajahChess);
const ids = (s: GameState) => engine.legalMoves(s).map((m) => m.id);
const seeded = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const LETTERS: Record<string, string> = { king: "k", queen: "q", rook: "r", bishop: "b", knight: "n", pawn: "p" };
const picture = (s: GameState) => s.board.map((row) => row.map((p) => (!p ? "." : p.player === "white" ? "M" : LETTERS[p.kind])).join("")).join("/");
const setups = Object.keys(SETUPS) as SetupId[];

describe("rules", () => {
  it("sets up one Maharajah against each army", () => {
    for (const id of setups) {
      const s = newGame(engine, id);
      expect(countArmy(s)).toBe(SETUPS[id].start);
      expect(s.currentPlayer).toBe("white");
      expect(s.extra.setup).toBe(id);
    }
  });
  it("the Maharajah moves as queen or knight from the middle of an empty board", () => {
    // 27 queen moves and 8 knight moves from d4, less those the lone king on a8 covers: a7.
    expect(ids(engine.fromFen("k7/8/8/8/3K4/8/8/8 w - - 0 1"))).toHaveLength(34);
  });
  it("it can't step onto an attacked square, take a guarded piece or ignore check", () => {
    const s = engine.fromFen("4k3/8/2p5/3p4/8/8/8/3K4 w - - 0 1");
    expect(ids(s)).not.toContain("d1d5");
    expect(ids(engine.fromFen("4k3/8/8/3p4/8/8/8/3K4 w - - 0 1"))).toContain("d1d5");
    const check = engine.fromFen("k2r4/8/8/8/8/8/8/3K4 w - - 0 1");
    expect(check.status).toMatchObject({ check: true });
    expect(ids(check).filter((id) => /^d1d[2-7]$/.test(id))).toEqual([]);
  });
  it("pawns never promote, and one on the last rank just stays there", () => {
    let s: GameState = engine.fromFen("k7/8/8/8/8/8/p6K/8 b - - 0 1");
    expect(ids(s)).toContain("a2a1");
    s = engine.apply(s, "a2a1");
    expect(s.board[7][0]).toMatchObject({ kind: "pawn", player: "black" });
    expect(engine.std.pseudoLegalMoves(s, "black").filter((m) => m.pieceKind === "pawn")).toEqual([]);
  });
  it("a bare king is not a draw, and a lone Maharajah can finish the job", () => {
    let s: GameState = engine.fromFen("8/8/3k4/8/8/8/8/K7 w - - 0 1");
    expect(s.status.phase).toBe("playing");
    const random = seeded(3);
    while (s.status.phase === "playing" && s.ply < 60) s = engine.apply(s, chooseBotMove(engine, s, "hard", { random, maxDepth: 4, timeLimitMs: 1e9 })!);
    expect(s.status).toMatchObject({ phase: "won", winner: "white", reason: "checkmate" });
    expect(explainEnd(engine, s)).toContain("The Maharajah on");
    expect(s.moveLog.at(-1)!.notation).toMatch(/^M.*#$/);
  }, 60_000);
});

describe("against the second rule book", () => {
  it("lists the same moves through whole random games from every army", () => {
    let positions = 0;
    setups.forEach((id, k) => {
      for (let g = 0; g < 30; g += 1) {
        const random = seeded(g * 7 + k + 1);
        let s: GameState = newGame(engine, id);
        const ref = new Referee({ classic: "rnbqkbnr", even: "r.bqkb.r", bold: "rnb.kbnr" }[id]);
        while (s.status.phase === "playing" && s.ply < 200) {
          const moves = engine.legalMoves(s);
          expect(moves.map((m) => m.id).sort()).toEqual(ref.moves());
          // The Maharajah rarely takes, so the army stays big and pawns run to the far side.
          const quiet = moves.filter((m) => !m.captures.length);
          const from = s.currentPlayer === "white" && quiet.length && random() < 0.8 ? quiet : moves;
          const move = from[Math.floor(random() * from.length)];
          s = engine.apply(s, move.id);
          ref.play(move.id);
          expect(picture(s)).toBe(ref.picture());
          positions += 1;
        }
        if (s.status.phase !== "playing") expect(explainEnd(engine, s).length).toBeGreaterThan(20);
      }
    });
    expect(positions).toBeGreaterThan(4000);
  }, 120_000);
});

describe("the classic game favours the army", () => {
  it("the published plan mates whatever the Maharajah does, without losing a piece", () => {
    const proof = proveClassic(engine);
    expect(proof).toMatchObject({ failures: [], piecesLost: 0 });
    expect(proof.replies).toBeGreaterThan(4000);
    expect(proof.longest).toBeLessThanOrEqual(24);
  }, 60_000);
});

describe("computer and panel", () => {
  it("every level plays legal, savable games as either side", () => {
    for (const level of ["easy", "casual", "medium", "hard", "expert"] as const) {
      const random = seeded(5);
      let s: GameState = newGame(engine, "even");
      while (s.status.phase === "playing" && s.ply < 50) {
        const id = chooseBotMove(engine, s, level, { random, timeLimitMs: 25 })!;
        expect(ids(s)).toContain(id);
        s = engine.apply(s, id);
        expect(JSON.parse(JSON.stringify(s))).toEqual(s);
      }
    }
  }, 60_000);
  it("safe squares match the legal moves, also on the army's turn", () => {
    const s = newGame(engine, "classic");
    expect(safeSquares(s, engine.std)).toBe(engine.legalMoves(s).length);
    expect(safeSquares(engine.apply(s, "e1e4"), engine.std)).toBeGreaterThan(5);
  });
});

describe("the end card after a resignation", () => {
  const start = newGame(engine, "even");
  const later = engine.apply(start, engine.legalMoves(start)[0].id);
  // Whoever's turn it is, it names the side that resigned.
  for (const [turn, state] of [["White", start], ["Black", later]] as const) {
    it(`on ${turn}'s turn`, () => {
      const white = engine.resign(state, "white"), black = engine.resign(state, "black");
      // Two players on one device.
      expect(explainEnd(engine, white, null)).toBe("The Maharajah resigned, so the army wins.");
      expect(explainEnd(engine, black, null)).toBe("The army resigned, so the Maharajah wins.");
      // Against a bot or online, from each side.
      expect(explainEnd(engine, white, "white")).toBe("You resigned, so the army wins.");
      expect(explainEnd(engine, white, "black")).toBe("The Maharajah resigned, so you win.");
      expect(explainEnd(engine, black, "black")).toBe("You resigned, so the Maharajah wins.");
      expect(explainEnd(engine, black, "white")).toBe("The army resigned, so you win.");
    });
  }
});
