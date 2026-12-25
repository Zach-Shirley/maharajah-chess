import { opponentOf, type PieceKind, type Player, type PlayerView } from "../game";
import { piecesLost } from "../captures";
import { pieceSprite } from "./PieceToken";

const ORDER: PieceKind[] = ["queen", "rook", "bishop", "knight", "pawn"];


// Row beside a player's name: the enemy pieces they have taken.
export function MaterialStrip({ view, player }: { view: PlayerView; player: Player }) {
  const enemy = opponentOf(player);
  const taken = piecesLost(view.moveLog, enemy);
  if (taken.length === 0) return null;

  const summary = ORDER.map((kind) => {
    const count = taken.filter((k) => k === kind).length;
    return count ? `${count} ${kind}${count > 1 ? "s" : ""}` : null;
  })
    .filter(Boolean)
    .join(", ");

  return (
    <span className={`material-strip takes-${enemy}`} aria-label={`Captured ${summary || "nothing"}`}>
      {ORDER.map((kind) => {
        const group = taken.filter((k) => k === kind);
        if (group.length === 0) return null;
        return (
          <span className={`material-group ${kind}`} key={kind} aria-hidden="true">
            {/* A long row of one kind would run off a phone screen: show one with a count. */}
            {(group.length > 8 ? group.slice(0, 1) : group).map((_, index) => (
              <img key={index} src={pieceSprite(enemy, kind)} alt="" draggable="false" />
            ))}
            {group.length > 8 ? <span className="material-count">×{group.length}</span> : null}
          </span>
        );
      })}
    </span>
  );
}
