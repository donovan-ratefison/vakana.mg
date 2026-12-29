# Changelog

This file records all notable changes to this project.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.2.1] - 2026-12-29

### Fixed

- On an Android tablet, the list of entries, the calendar and the threads did
  not show.

## [1.2.0] - 2026-12-29

### Added

- The Collection: import beads from a `.vakana` file of Vakana Studio.
  A collected bead has an image, a name and a meaning. You can use it in a
  note, in a thread and in a preset. The exports and the backup include it.
- "Create a bead" opens Vakana Studio from the Collection and the bead sheet.
  Settings > About also has a link.
- Web: Vakana Studio can send a lot directly to the app. The import preview
  opens after the unlock.
- Web: the PIN screens accept the digits and Backspace of the keyboard.
- Tablet and desktop layout, from 700 px: a menu at the left in place of the
  bottom bar. On a desktop, the note, the day, the thread and the settings open
  at the right of the list. The sheets are centered dialogs.
- Tablets can rotate. Phones stay in portrait.
- Web, large layout: `N` for a new note, `/` for search, Escape to close.
- `npm run go` starts the app in Expo Go. Backup does not work there.
- `VAKANA_TEST=1` builds a second app, "Vakana Test", with its own data.

### Changed

- The cord of a chain looks like twisted silk. It hangs a little between two
  beads, bends at the end of a row, is round in a loop, and ends in loose
  fibers. The SVG of a chain in the exports has the same cord.
- Org export, schema 4: a collected bead has the `:BEAD_NAME:` property.
- The intro slides are in a centered frame on a tablet or a computer.

### Fixed

- A titled note got a round bead when the user opened the bead sheet and
  closed it with no choice.
- The name or the description of a thread was lost when the user left the
  thread less than one second after the last key.
- Text typed during a save could stay unsaved when the user left the note.
- Web: the headers no longer keep an empty space for a status bar.
- Web: Skip and the dots of the intro slides showed an empty slide.

## [1.1.0] - 2026-11-09

### Added

- Org (Emacs) export of a single entry: a zip that holds an org-datetree
  body, the bead of the entry as an inline SVG, and the copied photos and
  voice notes.

## [1.0.0] - 2026-10-10

First public source release, under the Apache License 2.0. The development
of earlier versions (to 0.89.1) was in a private repository. This file
starts here.

### Changed

- The text in the app and in the guides uses Simplified Technical English.
- The fixed text in Org, Markdown and slide exports has new punctuation.
  For example, an Org comment headline is now `Comment: [timestamp]`.
