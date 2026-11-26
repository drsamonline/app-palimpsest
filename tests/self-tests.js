#!/usr/bin/env node
/* self-tests — Palimpsest. SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 · (c) 2026 Dr Sohil Momin
 * Done-means: a second entry leaves the first legible only as a ghost in the normal view and fully legible
 * after excavation; the export lists both in timestamp order and marks which was erased; a permanent entry
 * is still visible on the day a fast-pencil entry has faded to zero. */
"use strict";
var fs = require("fs"), path = require("path");
var ROOT = path.join(__dirname, "..");
var P = require(path.join(ROOT, "docs", "play", "palimpsest-core.js"));
var passed = 0, failed = [], group = "";
function section(n) { group = n; }
function ok(n, c, d) { if (c) { passed++; return; } failed.push(group + " :: " + n + (d ? " — " + d : "")); }
function eq(n, a, b) { ok(n, a === b, "expected " + JSON.stringify(b) + ", got " + JSON.stringify(a)); }
function read(f) { return fs.readFileSync(path.join(ROOT, f), "utf8"); }

var DAY = 86400000, T0 = Date.UTC(2026, 10, 1, 9, 0);

section("done means — the first entry is a ghost in the normal view");
var s = P.write(P.emptySurface(), { text: "first thought", ink: "pencil" }, T0).surface;
s = P.write(s, { text: "second thought", ink: "pencil" }, T0 + 3600000).surface;
var v = P.view(s, T0 + 3600000);
eq("the second is on top", v.top.text, "second thought");
eq("the first is a ghost", v.ghosts.length, 1);
eq("and it is marked as erased", v.ghosts[0].erased, true);
ok("it is only faintly legible", !v.ghosts[0].legible && v.ghosts[0].opacity < 0.35, v.ghosts[0].opacity);
eq("two entries are kept", s.entries.length, 2);
ok("nothing was deleted", s.entries[0].text === "first thought");

section("done means — fully legible after excavation");
var ex = P.excavate(s);
eq("both layers come back", ex.count, 2);
eq("oldest first", ex.rows[0].text, "first thought");
eq("the erased one is marked", ex.rows[0].erased, true);
ok("every layer is fully legible", ex.rows.every(function (r) { return r.text.length > 0; }));
ok("and the app says so", /every one fully legible/.test(ex.says), ex.says);

section("done means — the export lists both in order and marks the erased one");
var md = P.exportText(s);
ok("both entries are in the export", md.indexOf("first thought") >= 0 && md.indexOf("second thought") >= 0);
ok("oldest first", md.indexOf("first thought") < md.indexOf("second thought"));
ok("the erased one is marked ERASED", /first thought[\s\S]*ERASED|ERASED[\s\S]*first thought/.test(md), md.slice(0, 200));
eq("the top one is marked on top", /on top/.test(md.split("second thought")[0]) || /on top/.test(md), true);

section("done means — permanent ink is visible on the day the pencil has faded to zero");
var p = P.write(P.emptySurface(), { text: "in pencil", ink: "pencil" }, T0).surface;
p = P.write(p, { text: "in ink", ink: "permanent" }, T0 + 1000).surface;
var far = P.view(p, T0 + 60 * DAY);
eq("the pencil ghost has faded to zero", far.ghosts[0].opacity, 0);
eq("the permanent entry is still at full opacity", far.top.opacity, 1);
eq("and it is still the top entry", far.top.text, "in ink");
ok("a pencil entry on top also fades", P.view(P.write(P.emptySurface(), { text: "x", ink: "pencil" }, T0).surface, T0 + 30 * DAY).top.opacity < 0.05);

section("the mechanic — overwriting, not deleting");
var three = P.write(P.write(P.write(P.emptySurface(), { text: "a", ink: "pencil" }, T0).surface, { text: "b", ink: "pencil" }, T0 + 1).surface, { text: "c", ink: "pencil" }, T0 + 2).surface;
eq("three entries are kept", three.entries.length, 3);
eq("two are erased", three.entries.filter(function (e) { return e.erased; }).length, 2);
eq("the top is the last one", P.view(three, T0 + 3).top.text, "c");
/* only the entry that was ON TOP is covered by a new one; the older ghosts were covered earlier */
ok("the write says how many it covered", /Written over 1 entry/.test(P.write(three, { text: "d" }, T0 + 3).says), P.write(three, { text: "d" }, T0 + 3).says);

section("bad input");
eq("an entry with no words is refused", P.write(P.emptySurface(), {}, T0).field, "text");
eq("an unknown ink is refused", P.write(P.emptySurface(), { text: "x", ink: "gold" }, T0).field, "ink");
eq("no ink defaults to pencil", P.write(P.emptySurface(), { text: "x" }, T0).entry.ink, "pencil");

section("must-not — it must not grow a second job");
var core = read("docs/play/palimpsest-core.js");
ok("no tags, folders or search", !/\b(tags|labels|folders|search)\s*[:=]/i.test(core));
ok("no second store", (core.match(/localStorage/g) || []).length === 0);
ok("no network call", !/\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon/.test(core + read("docs/play/app.js")));
ok("the page forbids connections", /connect-src 'none'/.test(read("docs/play/index.html")));
ok("nothing is ever removed from the surface", !/splice|delete\s+/.test(core.replace(/not deleted|never deleted/g, "")));

section("storage");
var bad = P.parseState("{ broken surface");
eq("a broken surface is reported", bad.ok, false);
eq("it is marked unreadable", bad.unreadable, true);
ok("it was not replaced with a blank one", /NOT replaced with a blank one/.test(bad.reason), bad.reason);
ok("and says why a blank surface is worse", /look like you never wrote/.test(bad.reason), bad.reason);
eq("a blank surface on a fresh device is distinguished", P.parseState("").empty, true);
var round = P.parseState(P.serialize(s));
eq("a surface round-trips", round.surface.entries.length, 2);
eq("with its ghosts", P.view(round.surface, T0 + 3600000).ghosts.length, 1);
var thrown = P.exportFile("surface", { surface: s }, { when: "26/11/2026" }, function () { var e = new Error("q"); e.name = "QuotaExceededError"; throw e; });
eq("a failed write is reported", thrown.ok, false);
ok("the export is a markdown file dated for the day", /palimpsest-2026-11-26\.md/.test(P.exportFile("surface", { surface: s }, { when: "26/11/2026" }, function () { return true; }).filename));

section("shape — every script the page loads exists beside it");
var page = read("docs/play/index.html");
var srcs = (page.match(/<script[^>]+src="([^"]+)"/g) || []).map(function (t) { return t.replace(/.*src="([^"]+)"/, "$1"); });
srcs.forEach(function (x) { ok("script src resolves: " + x, fs.existsSync(path.join(ROOT, "docs", "play", x.replace(/^\.\//, "")))); });
ok("the landing page exists", fs.existsSync(path.join(ROOT, "docs", "index.html")));
ok("the page manifest exists", fs.existsSync(path.join(ROOT, "PAGES.json")));
ok("the web manifest exists", fs.existsSync(path.join(ROOT, "docs", "play", "manifest.webmanifest")));

var total = passed + failed.length;
if (!total) { console.error("self-tests: 0 assertions ran."); process.exit(1); }
if (failed.length) { console.error("self-tests: " + passed + "/" + total + " passed, " + failed.length + " FAILED"); failed.slice(0, 12).forEach(function (f) { console.error("  FAIL " + f); }); process.exit(1); }
console.log("self-tests: " + passed + "/" + total + " assertions passed");
