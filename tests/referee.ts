// A second rule book for Maharajah Chess, written on its own terms so it can disagree with the
// engine: a flat 64-letter board, make-the-move-and-look legality, no shared code.
const at = (name: string) => name.charCodeAt(0) - 97 + (Number(name[1]) - 1) * 8;
const name = (i: number) => "abcdefgh"[i % 8] + (Math.floor(i / 8) + 1);
// Lower-case letters are the army; M is the Maharajah.
export class Referee {
  b: string[];
  maha = true;
  castle = new Set(["k", "q"]);
  constructor(back: string) {
    this.b = Array(64).fill("");
    back.split("").forEach((k, i) => { this.b[56 + i] = k === "." ? "" : k; this.b[48 + i] = "p"; });
    this.b[4] = "M";
  }
  picture() {
    const rows = [];
    for (let r = 7; r >= 0; r -= 1) rows.push(this.b.slice(r * 8, r * 8 + 8).map((c) => c || ".").join(""));
    return rows.join("/");
  }
  hits(b: string[], from: number, to: number) {
    const k = b[from], dx = (to % 8) - (from % 8), dy = (to >> 3) - (from >> 3), ax = Math.abs(dx), ay = Math.abs(dy);
    if (!ax && !ay) return false;
    if (k === "p") return ax === 1 && dy === -1;
    if (ax * ay === 2) return k === "n" || k === "M";
    if (k === "n") return false;
    if (k === "k") return ax <= 1 && ay <= 1;
    const straight = !ax || !ay;
    if (!straight && ax !== ay) return false;
    if ((k === "r" && !straight) || (k === "b" && straight)) return false;
    for (let i = from + Math.sign(dx) + 8 * Math.sign(dy); i !== to; i += Math.sign(dx) + 8 * Math.sign(dy)) if (b[i]) return false;
    return true;
  }
  attacked(b: string[], square: number, byMaha: boolean) {
    return b.some((c, i) => c && (c === "M") === byMaha && this.hits(b, i, square));
  }
  moves() {
    const out: string[] = [];
    for (let i = 0; i < 64; i += 1) {
      const k = this.b[i];
      if (!k || (k === "M") !== this.maha) continue;
      for (let j = 0; j < 64; j += 1) {
        const t = this.b[j];
        if (t && (t === "M") === this.maha) continue;
        let can = this.hits(this.b, i, j);
        if (k === "p") can = (can && Boolean(t)) || (!t && j === i - 8) || (!t && i >> 3 === 6 && j === i - 16 && !this.b[i - 8]);
        if (can) out.push(name(i) + name(j));
      }
      if (k === "k" && i === 60) {
        const calm = (...squares: number[]) => squares.every((s) => !this.attacked(this.b, s, true));
        if (this.castle.has("k") && this.b[63] === "r" && !this.b[61] && !this.b[62] && calm(60, 61)) out.push("e8g8");
        if (this.castle.has("q") && this.b[56] === "r" && !this.b[57] && !this.b[58] && !this.b[59] && calm(60, 59)) out.push("e8c8");
      }
    }
    return out.filter((id) => {
      const next = this.after(id);
      return !this.attacked(next, next.indexOf(this.maha ? "M" : "k"), !this.maha);
    }).sort();
  }
  after(id: string) {
    const b = [...this.b], i = at(id.slice(0, 2)), j = at(id.slice(2, 4));
    if (b[i] === "k" && Math.abs(i - j) === 2) { b[(i + j) / 2] = "r"; b[j > i ? 63 : 56] = ""; }
    b[j] = b[i];
    b[i] = "";
    return b;
  }
  play(id: string) {
    this.b = this.after(id);
    for (const s of [id.slice(0, 2), id.slice(2, 4)]) {
      if (s === "e8" || s === "h8") this.castle.delete("k");
      if (s === "e8" || s === "a8") this.castle.delete("q");
    }
    this.maha = !this.maha;
  }
}
