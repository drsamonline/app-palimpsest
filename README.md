# Palimpsest

<!-- visual:start -->
<p align="center">
  <img src="assets/readme/card.svg" alt="app-palimpsest: A journal that overwrites itself." width="100%">
</p>
<!-- visual:end -->

A journal that overwrites itself. A new entry goes over the old one, which stays as a **ghost** — faint on
the surface, fully legible when you excavate it. **Nothing is deleted.**

- **Demo:** https://drsamonline.github.io/app-palimpsest/play/index.html
- **Landing page:** https://drsamonline.github.io/app-palimpsest/
- **Release:** https://github.com/drsamonline/app-palimpsest/releases/tag/app-latest
- **Plan row:** #27 of 37 in `drsamonline/forge` → `QUEUE/PLAN.json`
- **Specs absorbed:** `app-palimpsest` (lead)
- **Licence:** PolyForm Noncommercial 1.0.0
- **Sponsor:** [GitHub Sponsors](https://github.com/sponsors/drsamonline) · [Ko-fi](https://ko-fi.com/matneo) · [PayPal](https://paypal.me/drsohilmomin?locale.x=en_GB&country.x=IN) · [books](https://www.amazon.com/stores/author/B08ZT331LY/allbooks) · UPI `drsohilboi@ybl` — free, offline, no account

## Status

| | |
|---|---|
| **Built** | One surface; overwrite erases rather than deletes; ghosts at their real opacity; excavation of every layer; two inks (pencil fades to zero, permanent does not); markdown export marking the erased ones. |
| **Release** | Windows EXE, Android APK and Linux binary, built from this source by `app-builder` in CI. |
| **Not built** | Nothing else — no tags, folders, search or sync. The spec forbids a second job and the engine has no shape for one. |
| **Untested** | Whether fading is the right metaphor for a diary. The arithmetic is exact; the feeling is not testable. |

## The spec's "done means", counted

| The spec says | The test |
|---|---|
| a second entry leaves the first legible only as a ghost | top = "second thought"; 1 ghost at opacity 0.25, `legible: false` |
| and fully legible after the excavation gesture | both layers returned, oldest first, every one with its text |
| the export lists both in timestamp order and marks the erased one | markdown contains both, oldest first, with `ERASED` on the right one |
| a permanent entry is visible on the day a pencil entry has faded to zero | after 60 days: pencil ghost opacity **0**, permanent top opacity **1** |

## The two inks, and why the arithmetic matters

| Ink | Behaviour |
|---|---|
| fast pencil | halves every 3 days; below 1% it is **0** |
| permanent | always **1.0** |

A ghost is drawn at a quarter of its ink's opacity, so an erased **permanent** entry stays readable while
an erased **pencil** entry disappears entirely. That is the difference the spec's last clause is about.

## What it will not do

- **Delete anything.** An overwritten entry is marked erased; the text stays.
- **Grow a second job.** No tags, folders, search or sync.
- **Start blank over a broken surface.** A blank surface would look like you never wrote.
- **Use the internet.**

## When things go wrong

| Case | Behaviour |
|---|---|
| **Bad input** | No words → refused; an unknown ink → refused; no ink → pencil. |
| **No network** | Nothing changes. |
| **Storage full or unavailable** | **NOT SAVED**, surface unchanged on screen. |
| **Corrupt saved state** | Reported and offered for export, never replaced with a blank surface. |

## Tests

```bash
npm test                      # all three suites
node tests/self-tests.js      # engine — 47 assertions
node tests/ui-tests.js        # the page in jsdom — 20 assertions
node tests/page-smoke.js      # every local src/href resolves, nothing off-origin
```

`node test-node.js` runs all 5 suites in one go and prints the total, which is the number this section states:

```
70 passed, 0 failed
```

Mutation-tested six ways on 26/11/2026, all red: the old entry deleted (crash), ghosts fully legible (4
failures), permanent ink fading too (2), the export hiding erased entries (3), excavation showing only the
top layer (4), and a broken surface starting blank (5).

## A test that was wrong twice

My assertion about "how many entries a write covers" expected 2 and got 1 — because only the entry **on
top** is covered by a new one; the older ghosts were covered earlier. The second attempt still expected the
wrong number. The engine was right both times, and the comment now says why.

## Layout

```
docs/index.html              landing page
docs/play/index.html         the app — write, the surface, excavate, export
docs/play/app.js             DOM wiring: write, render the ghosts, excavate, export, save guard
docs/play/palimpsest-core.js the engine — inks, opacity, write, view, excavate, export
docs/play/web-kit.js         vendored kit (unmodified)
docs/play/export-kit.js      vendored kit (unmodified)
tests/self-tests.js          engine suite (47)
tests/ui-tests.js            page suite (20, jsdom)
tests/page-smoke.js          shape on disk
PAGES.json                   landing = docs/index.html, app = docs/play/index.html
```

## Where the spec was silent, and what was chosen

- **A ghost is a quarter of its ink's opacity.** Without that, an erased permanent entry would be as loud as the entry on top.
- **Pencil reaches exactly 0 below 1%**, rather than an asymptote that never quite vanishes — the spec's "faded to zero" needs a zero.
- **The export is markdown, not JSON.** It is a journal; a person should be able to read the strata without a tool.
- **Overwriting marks, never removes.** The one thing this app must not do is lose what you wrote.

## What is not built, and why

**Nothing.** This row's spec forbids a second job, and the honest response to a small spec is a small app:
one surface, two inks, an excavation, an export.