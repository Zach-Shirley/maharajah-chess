# Maharajah Chess: status

Checked 2026-12-24. Finished and playable. Live at https://zach-shirley.github.io/maharajah-chess/.

**Play:** `npm run build`, then `npm run preview`, or `npm run dev`.

**The game:** one piece that moves like a queen or a knight, against an army. Three armies: Classic (all 16), No knights (the default) and No queen.

## Is it fair?
- **Classic is not.** The published winning plan for the army beat every reply the Maharajah has at every step, without losing a piece, within 24 moves. The tests repeat that proof.
- **No knights is the closest to level at Medium strength:** Maharajah 30, army 40, 14 draws over 84 games. With one move more of thought the army won 9 of 12, with 2 draws.
- **No queen gives the Maharajah its best chance.** At Medium strength it won 12 to 2 with 2 draws. Between Hard as it first was and Expert, which played equally well, the army led 12 to 4 with 4 draws.
- **No single army is fair at every strength.** The better both sides play, the more the army gains. These three were picked from about nine armies tried in small samples, so read the figures as rough. Taking away one knight looked level in 24 games, then went 23 to 8 for the army in 40 more, and was dropped.

## Tested
- **Rules:** movement, no promotion and the winning plan are from Wikipedia; castling and draws from uchess.com. Neither says plainly who moves first. We chose the Maharajah, which their sample play implies. A second rule book, written separately, agreed on every move through 90 random games over all three armies. 117 tests pass.
- **Length:** usually 25 to 40 turns each.
- **Levels:** each pair played both sides. No knights: Casual beat Easy 18 to 8 (2 draws), Medium beat Casual 21 to 3 (4 draws). No queen: Hard beat Medium 14 to 4 (6 draws), Expert beat Hard 11 to 5 (8 draws). Hard first played as well as Expert, so it now looks less far ahead.
- **Speed:** at most 0.3 seconds of processor time a reply up to Medium, 0.6 on Hard and 3.2 on Expert (`tests/results/speed.txt`). While other programs were loading this PC, single replies took up to 4.7 seconds.
- **Controls:** mouse, touch and keyboard on the built page at 1366 by 768, 390 by 700, and sideways at 812 by 375 and 667 by 375. A full game at every level by touch, a reload mid-game, and play with the network off. Sound muted throughout.

## Not tested
A real phone, Safari, the sounds by ear, and a person playing against the levels.

## Only Zach can judge
- Is No knights the right default, or should the game open on the traditional full army?
- Is Casual a fair first opponent from each side? Easy playing the Maharajah beat Casual playing the army 8 to 4, so the Maharajah is the easier side for beginners.
- Does the turban read as the Maharajah at phone size?
