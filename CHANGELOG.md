# Changelog

Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Dates: dd/mm/yyyy.

## [Unreleased]

## [1.0.0] — 26/11/2026

### Added
- **One surface**: writing a new entry **erases** the one on top rather than deleting it.
- **Two inks**: fast pencil halves its opacity every three days and can reach **zero**; permanent ink is
  always at full opacity, so it is still there on the day a pencil entry has faded away.
- **Ghosts**: the normal view shows the top entry and the erased ones at their real (faint) opacity.
- **Excavation**: every layer, oldest first, fully legible.
- **Markdown export** listing each layer in time order, marking which were erased.
- Refusals: an entry with no words, an unknown ink; no ink defaults to pencil.
- An unreadable surface is reported and offered for export, **never** replaced with a blank one — a blank
  surface would look like you never wrote.
- A failed save says **NOT SAVED** and leaves the surface unchanged.
- PWA shell, CI (47 engine assertions + 20 in jsdom + page smoke), and the app-builder pipeline pinned to
  the canonical SHA for the EXE/APK/Linux release.

### Not built
- Nothing else. No tags, folders, search or sync — one surface, one job.
