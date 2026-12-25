# Maharajah Chess

One piece that moves like a queen or a knight, alone against an army. A traditional game played in India in the 1800s, also called *The Maharajah and the Sepoys*.

**[Play it in your browser](https://zach-shirley.github.io/maharajah-chess/)**. It works on phones and offline after the first visit.

![The Maharajah against the full army](docs/desk.jpg)

## Rules

- The Maharajah moves like a queen or like a knight, and moves first. It has no other pieces.
- Either side wins by checkmate. The Maharajah can't step onto an attacked square or ignore a check.
- The army is an ordinary chess army, castling included. Its pawns never promote.
- Stalemate, the same position three times, and fifty quiet moves each are draws.

## Is it fair?

The classic game isn't. A published plan wins for the army whatever the Maharajah does, and `npm test` checks it by trying every reply at every step. So there are three armies to choose from:

| Army | Between Medium-strength computer players | Between stronger ones |
| --- | --- | --- |
| Classic, all 16 pieces | favours the army | favours the army |
| No knights | close, army slightly ahead | favours the army |
| No queen | favours the Maharajah | army ahead, with many draws |

STATUS.md has the measurements.

## Status

Finished and playable, December 2026: five computer levels, or two players on one screen. Tested by scripts with mouse, touch and keyboard in Chrome. Not tested on a real phone, in Safari, or by a person playing the levels. STATUS.md has the measurements and known limits.

## Run it

```powershell
npm install
npm run dev
npm test
npm run build
```

`npm run arena -- r1bqkb1r/pppppppp 24 medium medium 3` plays the computer against itself with any army.

## How it's made

- `src/variant/maharajah.ts` holds the rules, on top of the Foundry chess engine in `src/engine`. `src/variant/plan.ts` is the proof about the classic game.
- `tests/referee.ts` is a second rule book, written separately, that must agree with the engine on every move.
- `tests/browser.mjs` plays the built game with mouse, touch and keyboard.
- The Maharajah, the board and the home scene are rendered by the scripts in `art/`.

## Sources and credits

Rules: [Wikipedia, "Maharajah and the Sepoys"](https://en.wikipedia.org/wiki/Maharajah_and_the_Sepoys) for the movement, no promotion and the winning plan, and [uchess.com](https://www.uchess.com/chess-variant/maharajah) for castling and draws.

Built by Claude (Anthropic) agents for Zach Shirley, who chose the game and set the requirements. The chess engine, interface and the army's piece models come from the Foundry chess kit. Fonts: Inter and Unbounded (SIL Open Font License, copies in `public/licenses`). Icons: Lucide (ISC).

All rights reserved; source is public to read.
