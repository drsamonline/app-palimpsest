/* app — the Palimpsest page. SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 · (c) 2026 Dr Sohil Momin
 * Wiring only: the inks, the ghosts and the excavation live in palimpsest-core.js. */
(function () {
  "use strict";
  var P = window.PalimpsestCore;
  var $ = function (id) { return document.getElementById(id); };
  var K = "palimpsest:surface";
  var state = { surface: P.emptySurface(), unreadable: null };

  var els = {
    status: $("status"), text: $("text"), ink: $("ink"), writeBtn: $("writeBtn"), writeSays: $("writeSays"),
    surface: $("surface"), topText: $("topText"), ghostWrap: $("ghostWrap"), surfaceSays: $("surfaceSays"),
    digBtn: $("digBtn"), digCard: $("digCard"), layerList: $("layerList"),
    exportBtn: $("exportBtn"), ioNote: $("ioNote")
  };

  function today() { var d = new Date(), p = function (n) { return (n < 10 ? "0" : "") + n; }; return p(d.getDate()) + "/" + p(d.getMonth() + 1) + "/" + d.getFullYear(); }
  function setStatus(k, m) { els.status.className = "status show " + k; els.status.textContent = m; }
  function node(t, c, x) { var n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; }

  function persist() {
    try { window.localStorage.setItem(K, P.serialize(state.surface)); return true; }
    catch (e) { setStatus("bad", "NOT SAVED: " + (e && e.name === "QuotaExceededError" ? "storage is full" : "storage is unavailable") + ". The surface on screen is unchanged."); return false; }
  }

  function render() {
    var v = P.view(state.surface, Date.now());
    els.topText.textContent = v.top ? v.top.text : "";
    els.ghostWrap.textContent = "";
    v.ghosts.forEach(function (g) {
      var d = node("div", "ghost", g.text);
      d.style.opacity = String(Math.max(0.06, g.opacity));
      d.appendChild(node("span", "meta", g.on + " " + g.clock + " \u00b7 " + (P.INKS[g.ink] || P.INKS.pencil).label + " \u00b7 ghost"));
      els.ghostWrap.appendChild(d);
    });
    els.surfaceSays.textContent = v.says;
  }

  function dig() {
    var ex = P.excavate(state.surface);
    els.digCard.hidden = false;
    els.layerList.textContent = "";
    ex.rows.forEach(function (r) {
      var li = node("li", r.erased ? "erased" : "", r.text);
      li.insertBefore(node("span", "meta", "layer " + r.layer + " \u00b7 " + r.on + " " + r.clock + " \u00b7 " + (P.INKS[r.ink] || P.INKS.pencil).label + (r.erased ? " \u00b7 erased" : " \u00b7 on top")), li.firstChild);
      els.layerList.appendChild(li);
    });
    setStatus("ok", ex.says);
  }

  function write() {
    var out = P.write(state.surface, { text: els.text.value, ink: els.ink.value }, Date.now());
    if (!out.ok) { setStatus("bad", out.reason); return; }
    state.surface = out.surface;
    var saved = persist();
    els.text.value = "";
    render();
    els.writeSays.textContent = out.says;
    if (saved) setStatus("ok", out.says);
    if (!els.digCard.hidden) dig();
  }

  function doExport() {
    var out = P.exportFile("surface", { surface: state.surface }, { when: today() }, function (name, text, mime) {
      if (!window.Export || typeof window.Export.save !== "function") throw new Error("the export kit did not load");
      window.Export.save(name, text, mime); return true;
    });
    if (out.ok) { els.ioNote.textContent = "Wrote " + out.filename + " \u2014 every layer, with the erased ones marked."; setStatus("ok", "Exported."); }
    else setStatus("bad", out.reason + ".");
  }

  els.writeBtn.addEventListener("click", write);
  els.digBtn.addEventListener("click", dig);
  els.exportBtn.addEventListener("click", doExport);

  var raw = null;
  try { raw = window.localStorage.getItem(K); } catch (e) { raw = null; }
  if (raw) {
    var parsed = P.parseState(raw);
    if (parsed.ok) state.surface = parsed.surface;
    else {
      state.unreadable = parsed;
      setStatus("bad", parsed.reason);
      var keep = node("button", "small", "Export the unreadable surface");
      keep.addEventListener("click", function () {
        var out = P.exportFile("raw", parsed, { when: today() }, function (name, text, mime) {
          if (!window.Export || typeof window.Export.save !== "function") throw new Error("the export kit did not load");
          window.Export.save(name, text, mime); return true;
        });
        setStatus(out.ok ? "ok" : "bad", out.ok ? "Wrote " + out.filename + "." : out.reason);
      });
      els.ioNote.parentNode.insertBefore(keep, els.ioNote);
    }
  }

  render();
  if (window.Loom && window.Loom.pwa) window.Loom.pwa.register("sw.js");
})();
