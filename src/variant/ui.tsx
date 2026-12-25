// The two numbers that tell the story of a game: the army's size and the Maharajah's way out.
import type { ReactNode } from "react";
import type { GameState, Piece, Player, PlayerView, Square } from "../engine";
import { engine } from "../game";
import { SETUPS, countArmy, safeSquares, type SetupId } from "./maharajah";

export type VariantUi = {
  pieceBadge?: (view: PlayerView, piece: Piece, square: Square) => ReactNode;
  squareClassName?: (view: PlayerView, square: Square, piece: Piece | null) => string;
  panel?: (state: GameState, view: PlayerView, viewer: Player | null) => ReactNode;
  endNote?: (state: GameState) => string;
};

export const VARIANT_UI: VariantUi = {
  panel: (state) => {
    const room = safeSquares(state, engine.std);
    const army = countArmy(state);
    return (
      <dl className="maha-tally">
        <div className={room <= 4 ? "tight" : ""}>
          <dt>Safe squares for the Maharajah</dt>
          <dd>{room}</dd>
        </div>
        <div>
          <dt>Army left</dt>
          <dd>{army} <small>of {SETUPS[state.extra.setup as SetupId].start}</small></dd>
        </div>
      </dl>
    );
  }
};
