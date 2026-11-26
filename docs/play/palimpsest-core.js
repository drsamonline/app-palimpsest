/* palimpsest-core — the engine behind Palimpsest.
 * SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
 * (c) 2026 Dr Sohil Momin
 *
 * ONE JOB: a journal on one surface that overwrites itself. A new entry goes over the old one, and the
 * old one survives as a ghost — legible only faintly in the normal view, and fully legible when you
 * excavate it.
 *
 * Two inks: 'fast pencil' fades with age (and can reach zero opacity), 'permanent' does not. That is the
 * whole mechanic, and the spec's done-means is about both: a pencil entry may fade to nothing while a
 * permanent one is still there on the same day.
 *
 * Nothing is deleted. An entry that is overwritten is marked erased, not removed — a journal that
 * deleted what you wrote would not be a palimpsest.
 *
 * Pure functions: no DOM, no network, no storage.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.PalimpsestCore = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var VERSION = "1.0.0";
  var INKS = { pencil: { id: "pencil", label: "fast pencil", halfLifeDays: 3 }, permanent: { id: "permanent", label: "permanent ink", halfLifeDays: null } };

  function clean(s) { return String(s == null ? "" : s).replace(/\s+/g, " ").trim(); }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function ddmm(ms) { var d = new Date(ms); return pad(d.getDate()) + "/" + pad(d.getMonth() + 1) + "/" + d.getFullYear(); }
  function hhmm(ms) { var d = new Date(ms); return pad(d.getHours()) + ":" + pad(d.getMinutes()); }

  function emptySurface() { return { entries: [], at: 0 }; }

  /* Opacity: permanent ink is 1 always; pencil halves every halfLifeDays and can reach 0. */
  function opacity(entry, now) {
    var ink = INKS[entry.ink] || INKS.pencil;
    if (ink.halfLifeDays === null) return 1;
    var days = Math.max(0, ((now || Date.now()) - entry.at) / 86400000);
    var o = Math.pow(0.5, days / ink.halfLifeDays);
    return o < 0.01 ? 0 : Math.round(o * 100) / 100;
  }

  function write(surface, input, now) {
    var text = clean(input && input.text);
    if (!text) return { ok: false, field: "text", reason: "an entry with no words is refused" };
    var ink = clean(input && input.ink) || "pencil";
    if (!INKS[ink]) return { ok: false, field: "ink", reason: "\u201c" + ink + "\u201d is not an ink (fast pencil or permanent)" };
    var at = now || Date.now();
    var s = clone(surface);
    /* the entry underneath is ERASED, not deleted: it stays, and it is what you excavate */
    var erased = 0;
    s.entries.forEach(function (e) { if (!e.erased) { e.erased = true; e.erasedAt = at; erased++; } });
    s.entries.push({ id: "e" + (s.entries.length + 1) + "-" + at, text: text, ink: ink, at: at, on: ddmm(at), clock: hhmm(at), erased: false, erasedAt: 0 });
    s.at = at;
    return {
      ok: true, surface: s, entry: s.entries[s.entries.length - 1], erasedCount: erased,
      says: "Written over " + (erased ? erased + " entry(ies), which stay as ghosts" : "a clean surface") + "."
    };
  }

  /* The normal view: what is on top, plus the ghosts at their faint opacity. */
  function view(surface, now) {
    var at = now || Date.now();
    var rows = (surface.entries || []).map(function (e) {
      var o = e.erased ? opacity(e, at) * 0.25 : opacity(e, at);
      return {
        id: e.id, text: e.text, ink: e.ink, on: e.on, clock: e.clock,
        erased: !!e.erased, ghost: !!e.erased, opacity: Math.round(o * 100) / 100,
        legible: o > 0.35, faint: o > 0 && o <= 0.35
      };
    });
    return {
      top: rows.filter(function (r) { return !r.erased; })[0] || null,
      ghosts: rows.filter(function (r) { return r.erased; }).reverse(),
      rows: rows,
      says: rows.length ? (rows.filter(function (r) { return !r.erased; }).length + " on top, " + rows.filter(function (r) { return r.erased; }).length + " underneath as ghosts.") : "The surface is blank."
    };
  }

  /* The excavation gesture: everything, fully legible, oldest first — the strata of the surface. */
  function excavate(surface) {
    var rows = (surface.entries || []).map(function (e, i) {
      return { id: e.id, layer: i + 1, text: e.text, ink: e.ink, on: e.on, clock: e.clock, erased: !!e.erased, erasedAt: e.erasedAt || 0 };
    }).sort(function (a, b) { return a.layer - b.layer; });
    return {
      rows: rows, count: rows.length,
      says: rows.length ? "Excavated " + rows.length + " layer(s), oldest first, every one fully legible." : "There is nothing under the surface."
    };
  }

  function serialize(surface) {
    return JSON.stringify({ version: VERSION, format: "palimpsest-1", surface: clone(surface) }, null, 2);
  }

  /* The export lists both entries in timestamp order and marks which one was erased. */
  function exportText(surface) {
    var rows = (surface.entries || []).slice().sort(function (a, b) { return a.at - b.at; });
    var lines = ["# Palimpsest", "", rows.length + " entr" + (rows.length === 1 ? "y" : "ies") + ", oldest first.", ""];
    rows.forEach(function (e, i) {
      lines.push("## " + (i + 1) + ". " + e.on + " " + e.clock + (e.erased ? "  \u2014 ERASED" : "  \u2014 on top") + "  (" + (INKS[e.ink] || INKS.pencil).label + ")");
      lines.push("");
      lines.push(e.text);
      lines.push("");
    });
    return lines.join("\n");
  }

  function clone(surface) {
    var s = surface || emptySurface();
    return {
      at: s.at || 0,
      entries: (s.entries || []).map(function (e) {
        return { id: e.id, text: e.text, ink: e.ink, at: e.at || 0, on: e.on || "", clock: e.clock || "", erased: !!e.erased, erasedAt: e.erasedAt || 0 };
      })
    };
  }

  function parseState(text) {
    var raw = String(text == null ? "" : text);
    if (!raw.trim()) return { ok: false, empty: true, reason: "the surface is blank on this device", raw: raw };
    var data;
    try { data = JSON.parse(raw); }
    catch (e) { return { ok: false, unreadable: true, reason: "The saved surface cannot be read. It was NOT replaced with a blank one \u2014 a blank surface would look like you never wrote. Export it to keep it.", raw: raw }; }
    if (!data || !data.surface || !Array.isArray(data.surface.entries)) return { ok: false, unreadable: true, reason: "The saved file holds no surface. Nothing was started over it; export it to keep it.", raw: raw };
    return { ok: true, surface: clone(data.surface), raw: raw };
  }

  function exportFile(what, payload, meta, writer) {
    meta = meta || {};
    if (typeof writer !== "function") return { ok: false, reason: "the file was not written: no writer is available in this browser" };
    var name, body, mime = "text/markdown;charset=utf-8";
    var when = String(meta.when || "").split("/");
    var stem = when.length === 3 ? when[2] + "-" + when[1] + "-" + when[0] : "undated";
    if (what === "surface") { name = "palimpsest-" + stem + ".md"; body = exportText(payload.surface); }
    else if (what === "raw") { name = "palimpsest-unreadable-" + stem + ".txt"; body = String(payload.raw || ""); mime = "text/plain;charset=utf-8"; }
    else return { ok: false, reason: "nothing was written: unknown export \u201c" + what + "\u201d" };
    try {
      var wrote = writer(name, body, mime);
      if (wrote === false) return { ok: false, filename: name, reason: "the file was not written: the browser refused the save" };
      return { ok: true, filename: name, bytes: body.length };
    } catch (e) {
      var why = e && e.name === "QuotaExceededError" ? "storage is full" : (e && e.message ? e.message : "storage is unavailable");
      return { ok: false, filename: name, reason: "the file was not written: " + why };
    }
  }

  return { version: VERSION, INKS: INKS, emptySurface: emptySurface, opacity: opacity, write: write,
    view: view, excavate: excavate, exportText: exportText, serialize: serialize, parseState: parseState, exportFile: exportFile };
});
