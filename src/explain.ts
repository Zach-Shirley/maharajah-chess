// Says in plain words why a finished game ended.
import { pieceLabel } from "./variant/maharajah";
import { opponentOf, playerName, squareName, type Engine, type GameState, type Player, type Square } from "./engine";

const list = (items: string[]) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`);

// `you` is the reader's own side against a bot or online, or null when both sides share the screen.
export function explainEnd(engine: Engine, state: GameState, you: Player | null = null): string {
  const { status } = state;
  if (status.phase === "playing") return "";
  const loser = state.currentPlayer;
  const enemy = loser === "white" ? "black" : "white";
  if (status.phase === "won" && status.reason === "checkmate") {
    const king = engine.std.findRoyal(state, loser);
    if (!king) return "";
    // Who attacks the king, and what stops it stepping away.
    const attackers = engine.std
      .pseudoLegalMoves(state, enemy, { tacticalOnly: true })
      .filter((move) => move.captures.some((c) => c.row === king.row && c.col === king.col));
    const named = [...new Map(attackers.map((m) => [m.pieceId, `the ${pieceLabel({ player: m.player, kind: m.pieceKind })} on ${squareName(m.from)}`])).values()];
    const steps = engine.std.pseudoLegalMoves(state, loser).filter((m) => m.pieceKind === engine.royal && !m.castle);
    const name = pieceLabel(state.board[king.row][king.col]!);
    const room = steps.length
      ? `${steps.length === 1 ? "The one square it could reach is" : `${steps.length === 2 ? "Both" : `All ${steps.length}`} squares it could reach are`} attacked`
      : "Its own pieces and the edge leave it nowhere to step";
    if (loser === "white") return `${cap(list(named))} ${named.length > 1 ? "attack" : "attacks"} the Maharajah on ${squareName(king as Square)}. ${room}, and it has nobody to help it.`;
    const help = attackers.length > 1 && named.length > 1 ? "and two attackers can't both be stopped" : "and nothing can take the attacker or block it";
    return `${cap(list(named))} ${named.length > 1 ? "attack" : "attacks"} the ${name} on ${squareName(king as Square)}. ${room}, ${help}.`;
  }
  if (status.reason === "stalemate") return `${loser === "white" ? "The Maharajah" : "The army"} isn't in check but has no legal move, so nobody wins.`;
  if (status.reason === "threefold-repetition") return "The same position came up three times with the same player to move, so the game is a draw.";
  if (status.reason === "fifty-move") return "Fifty moves each went by without a capture or a pawn move, so the game is a draw.";
  if (status.reason === "insufficient-material") return "Neither side has enough pieces left to force checkmate.";
  if (status.phase === "won" && status.reason === "resignation") {
    // Either side can resign at any time, so go by who won, not by whose turn it is.
    const quitter = opponentOf(status.winner);
    const who = you === quitter ? "You" : playerName(quitter);
    const wins = you === status.winner ? "you win" : `${playerName(status.winner).toLowerCase().replace("maharajah", "Maharajah")} wins`;
    return `${who} resigned, so ${wins}.`;
  }
  return "";
}

const cap = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
