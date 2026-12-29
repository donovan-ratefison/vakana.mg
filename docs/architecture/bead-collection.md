# Bead collection

The user makes beads in **Vakana Studio** (`https://studio.vakana.mg`, a static
website) and imports them. They come in a `.vakana` file, which holds one
**lot**, or in a link from the studio (see "Direct import"). The imported beads make the **Collection**. A
**collected bead** has an image, a name and a meaning.

| File | Function |
|---|---|
| `src/beads/lotFile.js` | `parseLot(text)`: checks a file. Pure. |
| `src/beads/art.js` | The registry of the images in memory. Pure. |
| `src/services/beadCollection.js` | File picker, import, lists, removal. |
| `src/web/lotLink.js` | Web only: reads a lot from the address. |
| `src/utils/studio.js` | `STUDIO_URL` and `openStudio()`, for each "Create a bead" button. |

## File

UTF-8 JSON, not a zip. Vakana Studio writes it and the app reads it.

```
{ "format": "vakana-lot", "version": 1,
  "id": "decouverte", "name": "Découverte", "description": "",
  "beads": [ {
    "id": "red-barrel-1k2j3h4g5f", "name": "Red Barrel", "variant": "Striped",
    "literal": "", "meaning": "", "description": "", "usage": "",
    "themes": [], "vintana": [], "fady": [],
    "image": "data:image/png;base64,…",
    "fallback": { "shape": "bar", "pattern": "striped", "mood": "charcoal" }
  } ] }
```

| Value | Limit |
|---|---|
| File | 40 MB |
| Beads in a lot | 1 to 200, each id one time |
| `id` of a lot, of a bead | `[a-z0-9-]`, 80 and 100 characters |
| `name`, `variant` | 200 characters, the name is not empty |
| `description` of a lot | 2000 characters |
| Texts of a bead | 5000 characters each |
| `themes`, `vintana`, `fady` | 20 labels of 100 characters each |
| `image` | Square inline PNG, 700 000 characters, 1024 pixels a side. Vakana Studio writes 256 pixels. |
| `fallback` | Keys of `src/beads/types.js` |

- All fields are necessary. One invalid value refuses the full file with a
  `LotError`, whose message is for the user. Unknown fields are dropped.
- The id of a bead contains a hash of its look: the same look has the same id.
- The file never contains a source, a reference or a link.

## Direct import (web)

The studio opens `https://app.vakana.mg/#lot=<data>`. `<data>` is base64url,
without padding, of the gzip of the UTF-8 JSON above, with a maximum of
1 000 000 characters. A browser never sends the fragment to a server.

1. `App.js` calls `watchLotLink` at the start. It reads the fragment then and
   on each `hashchange`, and removes it from the address and the history at
   once.
2. The data stays in the memory of `App.js` until the user unlocks the vault.
   At a first launch, that is after the slides and the new PIN.
3. `decodeLotLink` decompresses the data. It counts the output while it comes
   and stops above 40 MB, because a small link can hold a very large file. The
   result goes through `parseLot`, as a file does.
4. The Collection opens with the import preview. Vakana writes nothing before
   the user confirms.

Data that is not correct shows an error message and is dropped. If the page
must reload before the unlock (a new build, or a database held by another
window), `putBackLotLink` puts the data back in the address for the next page.

## The `vk:` shape

The app stores a bead by value: shape, pattern, mood, glyph. A collected bead
uses the same columns, with `shape = 'vk:' + id`, the pattern and the mood of
its `fallback`, and an empty glyph. Thus threads, snapshots, presets, filters
and the reshape operation need no change and no new column. The identity rule
stays the same: two beads with equal values are the same symbol.

A fusion that selects a collected shape also keeps its pattern and its mood.

## Storage

- `bead_lots`: one row for each lot.
- `collected_beads`: the texts, the image and the fallback of each bead.
- `bead_lot_items(lot_id, bead_id, position)`: a bead can be in many lots.

The image is text in the row, so backup and restore carry it with no change.

`importLot` replaces the lot that has the same id, in one transaction. A second
import of a file makes no duplicate.

`removeLot` removes the lot. A bead that is in no lot is not in the Collection
any more. Its row stays while a note, a thread or a preset uses it. The next
import or removal deletes it when nothing uses it (`SWEEP_SQL`).

## Rendering

`initDatabase` calls `loadBeadArt`, which replaces the full registry. Thus a
change of vault cannot show the images of the previous vault. A failure there
does not stop the start of the app.

- `drawnShape(shape)` gives the shape to draw. A collected bead with no image
  becomes its fallback shape, or `round` when the app does not know the bead.
- `artLabel(shape)` gives the name for screen readers and exports.
- `BeadView` draws the image in a square of `size`. The image has clear
  margins, so the chains draw the thread behind it.
- `src/beads/svg.js` writes an `<image>`. In a chain, equal beads share one
  image. Org, slides, HTML and PDF use this output.
- The registry accepts only an inline PNG, because a restored database is also
  content from the user. No renderer can load an outside address.

## Limits

- All images are in memory while the vault is open.
- Each different image adds its full size to an export. Android Print has a
  limit of approximately 2 MB for inline HTML, so a PDF of a thread with many
  different collected beads can fail. HTML, Org and slides have no such limit.

## The cord and the hole

The image shows the bead exactly from the side, with its hole on a horizontal
axis, so the cord goes in at the left edge and out at the right edge. The
optional field `hole` (`[x, y]`, parts of the width and height of the image)
is the right end of the bead at the height of the cord. The left end is its
mirror. For a pendant, `hole` is the hole itself.

- `BeadChain` puts a knot at each end, a little under the bead.
- The hole of a pendant is near the top (`isPendantArt`). In a chain, the
  pendant goes down until its hole is on the cord (`cordDrop` of `BeadView`),
  and it is never rotated.
- A lot without `hole` stays valid: the cord goes behind the bead. A new
  import of the lot adds the hole.
