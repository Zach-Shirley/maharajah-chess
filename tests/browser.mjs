// Plays the built game in a real, muted browser with mouse, touch and keyboard, and saves pictures.
//   npx vite preview --host 127.0.0.1 --port 4174      then      node tests/browser.mjs [url]
import { mkdirSync } from "node:fs";
import { openStudio } from "../art/browser.mjs";
const url = process.argv[2] ?? "http://127.0.0.1:4174/";
const only = process.argv[3];
const out = "art/out/shots"; mkdirSync(out, { recursive: true });
const { browser, page: first, close } = await openStudio({ width: 100, height: 100 }); await first.close();
let bad = 0; const check = (name, ok, extra = "") => { if (!ok) bad += 1; console.log(ok ? "ok" : "FAIL", name, extra); };
const KEY = "maharajah-chess:saved-game:v1";
async function open(w, h, touch) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch, deviceScaleFactor: touch ? 2 : 1 });
  const page = await ctx.newPage(); page.setDefaultTimeout(90000);
  page.on("pageerror", (e) => check("page error", false, e.message)); page.on("console", (m) => m.type() === "error" && check("console error", false, m.text()));
  await page.addInitScript(() => { localStorage.setItem("maharajah-chess:muted", "1"); });
  await page.goto(url); await page.waitForTimeout(700);
  const hit = (sel) => (touch ? page.tap(sel) : page.click(sel)); const sq = (s) => hit(`[data-square="${s}"]`);
  const saved = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? "null"), KEY);
  const fits = async (n) => check(`${n}: nothing wider than the screen`, await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  const shot = (n) => page.screenshot({ path: `${out}/${w}-${n}.png` });
  return { ctx, page, hit, sq, saved, fits, shot };
}
const start = async (g, level, side = "Maharajah") => { await g.page.getByRole("button", { name: /Play a Bot/ }).click(); await g.page.getByRole("radio", { name: new RegExp("^" + level) }).click(); await g.page.getByRole("radio", { name: side, exact: true }).click(); await g.page.getByRole("button", { name: "Start game" }).click(); const ok = g.page.getByRole("button", { name: "Got it" }); if (await ok.count()) await ok.click(); };
try {
  if (!only || only === "controls") for (const [w, h, touch] of [[1366, 768, false], [390, 700, true]]) {
    const g = await open(w, h, touch); await g.shot("home"); await g.fits("home"); if (KEY.startsWith("spawner")) { await g.page.getByRole("button", { name: /Play a Bot/ }).click(); await g.page.waitForTimeout(300); await g.shot("setup"); await g.fits("setup"); await g.page.keyboard.press("Escape"); }
    await g.page.getByRole("button", { name: /How to play/ }).click(); await g.page.waitForTimeout(300); await g.shot("rules"); await g.fits("rules"); await g.page.getByRole("button", { name: "Got it" }).click();
    await g.page.getByRole("button", { name: /Play a Bot/ }).click(); await g.page.waitForTimeout(300); await g.shot("setup"); await g.fits("setup"); await g.page.keyboard.press("Escape");
    await g.page.getByRole("button", { name: /Pass & Play/ }).click(); await g.page.getByRole("radio", { name: /Classic/ }).click(); await g.page.getByRole("button", { name: "Start game" }).click();
    if (await g.page.getByRole("button", { name: "Got it" }).count()) await g.page.getByRole("button", { name: "Got it" }).click();
    check("classic has the full army", await g.page.locator('[data-piece^="black"]').count() === 16);
    await g.sq("e1"); check("queen and knight squares", await g.page.locator(".legal-square").count() === 22, await g.page.locator(".legal-square").count()); await g.page.waitForTimeout(250); await g.shot("moves");
    for (const s of ["f3", "d7", "d5", "f3", "h5"]) await g.sq(s);
    await g.page.waitForTimeout(400); await g.shot("game"); await g.fits("game");
    await g.page.getByRole("button", { name: "Undo" }).click(); check("undo", await g.page.locator('[data-square="f3"][data-piece="white-king"]').count() === 1);
    await g.page.reload(); await g.page.waitForTimeout(500); check("a reload keeps the game and the army", await g.page.locator('[data-square="f3"][data-piece="white-king"]').count() === 1 && /Classic/.test(await g.page.locator(".game-panel-header").innerText()));
    const small = await g.page.evaluate(() => [...document.querySelectorAll("button")].filter((b) => !b.dataset.square && b.offsetParent && b.getBoundingClientRect().height < 43 && !b.classList.contains("move-part")).map((b) => b.innerText || b.ariaLabel)); check("buttons are big enough to tap", !touch || !small.length, small.join("|"));
    if (!touch) { await g.page.locator('[data-square="f3"]').focus(); await g.page.keyboard.press("Enter"); await g.page.keyboard.press("ArrowUp"); await g.page.keyboard.press("Enter"); check("keyboard: arrows and Enter move", await g.page.locator('[data-square="f4"][data-piece="white-king"]').count() === 1); }
    await g.page.getByRole("button", { name: /Hint/ }).click(); await g.page.waitForFunction(() => /Hint:/.test(document.querySelector(".turn-status").innerText)); check("hint", true, (await g.page.locator(".turn-status").innerText()).replace(/\s+/g, " "));
    await g.ctx.close();
  }
  if (!only || only === "resign") for (const [mode, side] of [["bot", "Maharajah"], ["bot", "Army"], ["pass", "first"]]) {
    const g = await open(390, 700, true); if (mode === "bot") await start(g, "Easy", side); else { await g.page.getByRole("button", { name: /Pass & Play/ }).tap(); const go = g.page.getByRole("button", { name: "Start game" }); if (await go.count()) await go.tap(); const ok = g.page.getByRole("button", { name: "Got it" }); if (await ok.count()) await ok.tap(); }
    await g.page.waitForFunction(() => document.querySelector(".movable-square")); await g.page.getByRole("button", { name: "Resign", exact: true }).first().tap(); await g.page.waitForTimeout(300); await g.page.locator(".modal-dialog [data-autofocus]").tap();
    const why = await g.page.locator("[data-why]").innerText(); check(`resign, ${mode} ${side}`, mode === "bot" ? why.startsWith("You resigned") : /^The Maharajah resigned/.test(why), `${await g.page.locator(".modal-dialog h2").innerText()} | ${why}`); await g.page.waitForTimeout(300); await g.shot(`resign-${mode}-${side}`); await g.ctx.close();
  }
  if (!only || only === "sideways") for (const [w, h] of [[812, 375], [667, 375]]) {
    const g = await open(w, h, true); await g.shot("home");
    const inView = (name) => g.page.getByRole("button", { name }).evaluate((e) => { const r = e.getBoundingClientRect(), y = Math.min(innerHeight - 1, r.bottom - 2); return r.top >= 0 && r.bottom <= innerHeight && e.contains(document.elementFromPoint(r.left + r.width / 2, y)); });
    check(`sideways home ${w}: every button in view`, await inView(/Play a Bot/) && await inView(/Pass & Play/) && await inView(/How to play/));
    await g.page.getByRole("button", { name: /Play a Bot/ }).tap(); await g.page.waitForTimeout(300); await g.shot("setup"); check(`sideways setup ${w}: Start game in view`, await inView("Start game")); check(`sideways setup ${w}: opens at the top`, await g.page.locator(".modal-dialog").evaluate((e) => e.scrollTop === 0 && e.getBoundingClientRect().top >= 0)); check(`sideways setup ${w}: nothing hidden below`, await g.page.locator(".modal-dialog").evaluate((e) => e.scrollHeight <= e.clientHeight + 1));
    await g.page.getByRole("button", { name: "Start game" }).tap(); const ok = g.page.getByRole("button", { name: "Got it" }); if (await ok.count()) await ok.tap();
    await g.page.waitForFunction(() => document.querySelector(".movable-square")); await g.page.evaluate(() => document.querySelector(".movable-square").click()); await g.page.evaluate(() => document.querySelector(".legal-square").click()); await g.page.waitForTimeout(800);
    await g.page.getByRole("button", { name: "Return home" }).tap(); await g.page.waitForTimeout(500); await g.shot("continue"); check(`sideways home ${w}: Continue and the rest in view`, await inView(/Continue/) && await inView(/Play a Bot/) && await inView(/Pass & Play/) && await inView(/How to play/));
    await g.fits(`sideways ${w}`); await g.ctx.close();
  }
  if (!only || only === "sideways") { const g = await open(700, 390, true); await g.shot("home"); await start(g, "Easy"); await g.page.waitForTimeout(400); await g.shot("game"); await g.fits("sideways"); await g.ctx.close(); }
  if (!only || only === "levels") for (const [level, side] of [["Easy", "Army"], ["Casual", "Army"], ["Medium", "Maharajah"], ["Hard", "Army"], ["Expert", "Maharajah"]]) {
    // A full game by touch: the test's side plays loose captures-first moves until it's over.
    const g = await open(390, 700, true); await start(g, level, side); let slow = 0, turns = 0;
    while (turns < 160) {
      const t = Date.now(); await g.page.waitForFunction(() => document.querySelector(".movable-square") || document.querySelector("[data-why]")); slow = Math.max(slow, turns ? Date.now() - t : 0);
      if (await g.page.locator("[data-why]").count()) break;
      const pick = await g.page.evaluate(() => { const all = [...document.querySelectorAll(".movable-square")].map((e) => e.dataset.square); const fed = all.filter((s) => document.querySelector(`[data-square="${s}"].fed-square`)); const list = fed.length && Math.random() < 0.6 ? fed : all; return list[Math.floor(Math.random() * list.length)]; });
      await g.sq(pick);
      const to = await g.page.evaluate(() => { const l = [...document.querySelectorAll(".legal-square")]; const c = l.filter((e) => e.classList.contains("capture-square")); const p = (c.length ? c : l); return p[Math.floor(Math.random() * p.length)]?.dataset.square; });
      if (!to) { await g.page.keyboard.press("Escape"); continue; }
      await g.sq(to); turns += 1; await g.page.waitForTimeout(60);
    }
    const end = await g.page.locator(".modal-dialog").innerText().catch(() => "no ending"); await g.page.waitForTimeout(500); await g.shot(`end-${level}`);
    check(`${level}, playing the ${side}: a whole game`, /attack|draw|Neither|no legal/.test(end), `${turns} turns, slowest reply ${slow} ms | ${end.replace(/\s+/g, " ").slice(0, 330)}`); await g.ctx.close();
  }
} finally { await close(); }
console.log(bad ? `${bad} failed` : "all good"); process.exitCode = bad ? 1 : 0;
