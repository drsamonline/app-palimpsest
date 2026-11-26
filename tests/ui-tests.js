#!/usr/bin/env node
/* ui-tests — the Palimpsest page in a real DOM (jsdom). SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 · (c) 2026 Dr Sohil Momin */
"use strict";
var fs = require("fs"), path = require("path"), { JSDOM } = require("jsdom");
var ROOT = path.join(__dirname, ".."), PLAY = path.join(ROOT, "docs", "play");
var passed = 0, failed = [];
function ok(n, c, d) { if (c) { passed++; return; } failed.push(n + (d ? " — " + d : "")); }
function eq(n, a, b) { ok(n, a === b, "expected " + JSON.stringify(b) + ", got " + JSON.stringify(a)); }
function build(seed) {
  var dom = new JSDOM(fs.readFileSync(path.join(PLAY, "index.html"), "utf8"), { url: "https://example.test/play/index.html", runScripts: "outside-only", pretendToBeVisual: true });
  var w = dom.window;
  if (seed) Object.keys(seed).forEach(function (k) { w.localStorage.setItem(k, seed[k]); });
  w.URL.createObjectURL = function () { return "blob:x"; }; w.URL.revokeObjectURL = function () {};
  w.HTMLAnchorElement.prototype.click = function () {};
  ["web-kit.js", "export-kit.js", "palimpsest-core.js", "app.js"].forEach(function (f) { w.eval(fs.readFileSync(path.join(PLAY, f), "utf8")); });
  return dom;
}
var dom = build(null), w = dom.window, d = w.document, $ = function (id) { return d.getElementById(id); };
ok("the engine loaded", !!w.PalimpsestCore);
eq("the surface starts blank", $("topText").textContent, "");

$("text").value = "first thought"; $("ink").value = "pencil"; $("writeBtn").click();
ok("the first entry is on the surface", $("topText").textContent === "first thought", $("topText").textContent);
eq("the text box is cleared", $("text").value, "");
eq("no ghosts yet", d.querySelectorAll("#ghostWrap .ghost").length, 0);

$("text").value = "second thought"; $("writeBtn").click();
eq("the second is on top", $("topText").textContent, "second thought");
eq("the first is a ghost", d.querySelectorAll("#ghostWrap .ghost").length, 1);
ok("and the ghost is faint", parseFloat(d.querySelector("#ghostWrap .ghost").style.opacity) < 0.35, d.querySelector("#ghostWrap .ghost").style.opacity);
ok("the ghost still holds its words", /first thought/.test($("ghostWrap").textContent));

$("digBtn").click();
eq("excavation shows both layers", d.querySelectorAll("#layerList li").length, 2);
ok("oldest first", /layer 1/.test(d.querySelector("#layerList li").textContent), d.querySelector("#layerList li").textContent);
ok("the erased one is marked", /erased/.test($("layerList").textContent));
ok("both are fully legible", /first thought/.test($("layerList").textContent) && /second thought/.test($("layerList").textContent));

$("text").value = ""; $("writeBtn").click();
ok("an empty entry is refused", /no words/.test($("status").textContent), $("status").textContent);

$("exportBtn").click();
ok("the strata export", /Wrote palimpsest-\d{4}-\d\d-\d\d\.md/.test($("ioNote").textContent), $("ioNote").textContent);
var saved = w.localStorage.getItem("palimpsest:surface");
var dom2 = build({ "palimpsest:surface": saved });
var d2 = dom2.window.document;
eq("the reload keeps the top entry", d2.getElementById("topText").textContent, "second thought");
eq("and the ghost", d2.querySelectorAll("#ghostWrap .ghost").length, 1);

var dom3 = build({ "palimpsest:surface": "{ broken" });
var d3 = dom3.window.document;
ok("a broken surface is reported", /cannot be read/.test(d3.getElementById("status").textContent));
ok("and not replaced with a blank one", /NOT replaced with a blank one/.test(d3.getElementById("status").textContent));

var dom4 = build(null), w4 = dom4.window, d4 = dom4.window.document;
Object.defineProperty(w4, "localStorage", { configurable: true, get: function () {
  return { getItem: function () { return null; }, setItem: function () { var e = new Error("q"); e.name = "QuotaExceededError"; throw e; }, removeItem: function () {}, clear: function () {} }; } });
d4.getElementById("text").value = "x"; d4.getElementById("writeBtn").click();
ok("a failed save says NOT SAVED", /NOT SAVED:/.test(d4.getElementById("status").textContent), d4.getElementById("status").textContent);

var total = passed + failed.length;
if (!total) { console.error("ui-tests: 0 assertions ran."); process.exit(1); }
if (failed.length) { console.error("ui-tests: " + passed + "/" + total + " passed, " + failed.length + " FAILED"); failed.forEach(function (f) { console.error("  FAIL " + f); }); process.exit(1); }
console.log("ui-tests: " + passed + "/" + total + " assertions passed");
