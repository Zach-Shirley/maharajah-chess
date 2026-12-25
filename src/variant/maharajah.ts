// MAHARAJAH CHESS. White has one piece that moves like a queen or a knight. Black has an army.
//
// In the engine the Maharajah is White's "king": it is the piece that can be checked and mated.
// Only its movement and its attack differ from a real king.
import { defineVariant, squareName, type Engine, type GameState, type Move, type Piece, type Square, type StdRules } from "../engine";

const KNIGHT = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]] as const;
const LINES = [[-1, -1], [-1, 1], [1, -1], [1, 1], [-1, 0], [1, 0], [0, -1], [0, 1]] as const;

export const findMaharajah = (state: GameState): Square | null => {
  for (let row = 0; row < 8; row += 1) for (let col = 0; col < 8; col += 1) {
    const piece = state.board[row][col];
    if (piece && piece.player === "white") return { row, col };
  }
  return null;
};
export const countArmy = (state: Pick<GameState, "board">) => state.board.flat().filter((piece) => piece?.player === "black").length;

// The army's line-up. STATUS.md has the results behind each line.
export type SetupId = "classic" | "even" | "bold";
export type MahaExtra = { setup: SetupId };
export const SETUPS: Record<SetupId, { name: string; line: string; fen: string; start: number }> = {
  classic: { name: "Classic", line: "The traditional full army. It has the advantage.", fen: "rnbqkbnr/pppppppp/8/8/8/8/8/4K3 w kq - 0 1", start: 16 },
  even: { name: "No knights", line: "Fairest for casual players.", fen: "r1bqkb1r/pppppppp/8/8/8/8/8/4K3 w kq - 0 1", start: 14 },
  bold: { name: "No queen", line: "Fairest for strong players. Easier for the Maharajah.", fen: "rnb1kbnr/pppppppp/8/8/8/8/8/4K3 w kq - 0 1", start: 15 }
};
export const newGame = (engine: Engine, setup: SetupId = "even"): GameState<MahaExtra> => {
  const state = engine.fromFen(SETUPS[setup].fen);
  return { ...state, extra: { setup } };
};
export const pieceLabel = (piece: Pick<Piece, "player" | "kind">) => (piece.player === "white" ? "Maharajah" : piece.kind);

// How many squares the Maharajah could step to without being attacked there.
export function safeSquares(state: GameState, std: StdRules): number {
  const at = findMaharajah(state);
  if (!at) return 0;
  const piece = state.board[at.row][at.col]!;
  return maharajahChess.pieceMoves!(state, piece, at, std, {}).filter((move) => std.isLegal(state, move)).length;
}

export const maharajahChess = defineVariant<MahaExtra>({
  id: "maharajah-chess",
  name: "Maharajah Chess",
  tagline: "Foundry Chess",
  summary: "One piece that moves like a queen or a knight, alone against an army.",
  rules: [
    { title: "The Maharajah", text: "It moves like a queen or like a knight, whichever you choose each turn. It has no other pieces, and it moves first." },
    { title: "Check and winning", text: "The Maharajah wins by checkmating the king. The army wins by checkmating the Maharajah, so it can't step onto an attacked square, take a guarded piece or ignore a check." },
    { title: "The army", text: "Ordinary chess pieces, castling included. Its pawns never promote: a pawn that reaches the far side stays there as a pawn." },
    { title: "Is it fair?", text: "Not with the full army: if it plays perfectly, it always wins. So you can leave out its knights, which is about level for casual players, or its queen, which is closer to level for strong ones. The better both sides play, the more the army gains." },
    { title: "Playing the Maharajah", text: "Take loose pieces early, and look for checks that also hit something else. Leave before the exits close." },
    { title: "Playing the army", text: "Keep every piece guarded by another and take squares away a few at a time. Watch for knight jumps." },
    { title: "Draws", text: "No legal move while not in check, the same position three times, or fifty moves each without a capture or pawn move." }
  ],
  hideStandardRules: true,
  credit: "A traditional game played in India in the 1800s, also called The Maharajah and the Sepoys. This version is an independent one by Foundry.",
  startFen: SETUPS.even.fen,
  initExtra: () => ({ setup: "even" as SetupId }),

  pieceMoves(state, piece, from, std, options) {
    if (piece.player === "black") {
      const moves = std.pieceMoves(state, piece, from, options);
      if (piece.kind !== "pawn") return moves;
      // Pawns never promote here: one that reaches the end simply stays there.
      return moves.filter((move) => !move.promotion || move.promotion === "queen").map((move) => {
        if (!move.promotion) return move;
        const { promotion: _none, ...plain } = move;
        return { ...plain, id: squareName(move.from) + squareName(move.to) };
      });
    }
    const out: Move[] = [];
    const add = (row: number, col: number) => {
      const target = state.board[row][col];
      if (target?.player === "white" || (!target && options.tacticalOnly)) return;
      const to = { row, col };
      out.push({ id: squareName(from) + squareName(to), pieceId: piece.id, pieceKind: piece.kind, player: piece.player, from, to, captures: target ? [{ row, col, pieceId: target.id }] : [] });
    };
    for (const [dr, dc] of KNIGHT) {
      const row = from.row + dr, col = from.col + dc;
      if (row >= 0 && col >= 0 && row < 8 && col < 8) add(row, col);
    }
    for (const [dr, dc] of LINES) {
      for (let row = from.row + dr, col = from.col + dc; row >= 0 && col >= 0 && row < 8 && col < 8; row += dr, col += dc) {
        add(row, col);
        if (state.board[row][col]) break;
      }
    }
    return out;
  },

  isSquareAttacked(state, square, by, std) {
    if (by === "black") return std.isSquareAttacked(state, square, by);
    const at = findMaharajah(state);
    if (!at) return false;
    const dr = square.row - at.row, dc = square.col - at.col;
    if (!dr && !dc) return false;
    if (Math.abs(dr * dc) === 2) return true;
    if (dr && dc && Math.abs(dr) !== Math.abs(dc)) return false;
    const sr = Math.sign(dr), sc = Math.sign(dc);
    for (let row = at.row + sr, col = at.col + sc; row !== square.row || col !== square.col; row += sr, col += sc) if (state.board[row][col]) return false;
    return true;
  },

  // The engine calls "too little material" a draw, but here a lone Maharajah can still mate a bare
  // king, and the Maharajah itself is all White ever has.
  outcome(state, context, std) {
    const result = std.outcome(state, context);
    if (result?.reason !== "insufficient-material") return result;
    if ((state.positionCounts[std.positionKey(state)] ?? 0) >= 3) return { winner: null, reason: "threefold-repetition", message: "Draw by threefold repetition" };
    if (state.halfmoveClock >= 100) return { winner: null, reason: "fifty-move", message: "Draw by the fifty-move rule" };
    return null;
  },

  // M for the Maharajah, so it isn't mistaken for a king in the move list.
  notation: (_state, move, san) => (move.player === "white" ? san.replace(/^K/, "M") : san),

  // For the army: its pieces, whether each is guarded, and the squares it takes from the Maharajah.
  evaluate(state, me, std) {
    const at = findMaharajah(state);
    if (!at) return me === "white" ? -90000 : 90000;
    let army = 0;
    let loose = 0;
    for (let row = 0; row < 8; row += 1) for (let col = 0; col < 8; col += 1) {
      const piece = state.board[row][col];
      if (!piece || piece.player !== "black") continue;
      army += std.pieceValue(piece.kind);
      if (piece.kind !== "king" && !std.isSquareAttacked(state, { row, col }, "black")) loose += 14 + std.pieceValue(piece.kind) * 0.04;
      if (piece.kind === "pawn") army += Math.min(row, 4) * 3;
    }
    // A thin army can't trap it any more: drive the king to the edge and mate.
    let hunt = 0;
    if (army < 1100) {
      const king = std.findRoyal(state, "black")!;
      hunt = Math.max(Math.abs(king.row - 3.5), Math.abs(king.col - 3.5)) * 40 - Math.max(Math.abs(king.row - at.row), Math.abs(king.col - at.col)) * 12;
      for (const [dr, dc] of LINES) {
        const row = king.row + dr, col = king.col + dc;
        if (row < 0 || col < 0 || row > 7 || col > 7 || state.board[row][col]?.player === "black" || maharajahChess.isSquareAttacked!(state, { row, col }, "white", std)) hunt += 14;
      }
    }
    let room = 0;
    for (const move of maharajahChess.pieceMoves!(state, state.board[at.row][at.col]!, at, std, {})) if (!std.isSquareAttacked(state, move.to, "black")) room += 1;
    const edge = Math.max(Math.abs(at.row - 3.5), Math.abs(at.col - 3.5));
    // The fewer safe squares are left, the more each one matters.
    const cramped = room < 8 ? (8 - room) * (8 - room) * 6 : 0;
    const score = army - 2200 - loose - room * 7 + cramped + edge * 4 - hunt;
    return me === "black" ? score : -score;
  }
});
