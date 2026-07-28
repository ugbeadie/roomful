# Roomful

**Know what you own.**

Catalogue everything in your home, room by room, so you have proof of contents if you ever need to make an insurance claim.

**[roomful.ugbeadie.com](https://roomful.ugbeadie.com)** · installable · works with no signal

Nothing is uploaded. No account, no server, no analytics. Every photo and value stays in your browser's own storage on your own device. That constraint is the product: the moment you upload photographs of everything you own to somebody else's server, you have created a different and worse problem.

<!-- TODO: replace with a looping GIF of the capture loop on a phone -->
![Roomful on mobile and desktop](docs/preview.png)

## What it does

Walk around the house with your phone. Photograph a thing, name it, put a value on it, and the camera reopens for the next one. About eight seconds per item. Later, at a laptop, fix the values you guessed at, add serial numbers off the receipts, and export a dated PDF or CSV for your insurer.

The two devices do different jobs, so they get different layouts. The phone is a capture loop: one screen at a time, camera first, optional fields hidden. The desktop is a review surface: rooms, items and the edit panel all visible at once, because that's when serial numbers actually get typed.

Because there is no server, each device keeps its own copy. Moving an inventory from a phone to a laptop is a backup file you export and import. Everything travels, photos included.

## Features

- **Capture loop.** Photograph, name, value, save, and the camera reopens. Serial number and purchase date are optional and left for later.
- **Rooms.** Create, rename and delete. Deleting a room removes its items and their photos in one transaction.
- **Live totals.** Per room and overall, computed on read so they always reconcile.
- **Search** across items in a room.
- **Photo replace.** Swap an item's photo. Like every other edit, it's pending until you press Save.
- **PDF export.** A dated document grouped by room, with photos, subtotals and a grand total.
- **CSV export.** UTF-8 with a BOM and RFC 4180 quoting, with raw numbers so a spreadsheet can sum them.
- **Backup and restore.** A JSON file carrying rooms, items and photos to another device. Restore merges by default and matches rooms by name, so a Kitchen created separately on each device becomes one Kitchen rather than two.
- **Storage indicator.** How much space the inventory occupies, so the "it's all on your device" claim is visible rather than just stated.
- **Installable.** Add to home screen, launch without browser chrome, open with no signal.

## Running it

```bash
pnpm install
pnpm dev
```

The service worker only registers in a production build, so to test offline behaviour:

```bash
pnpm build
pnpm preview
```

## Stack

React 18, TypeScript, Vite, Tailwind v4, Zustand, IndexedDB via `idb`, React Router, vite-plugin-pwa.

No backend. No component library. 66 KB gzipped.

## Notes on some decisions

**IndexedDB rather than localStorage.** localStorage caps at roughly 5 MB and stores strings only, so photographs would need base64 encoding, which inflates them by a third and blocks the main thread. Ten items would exhaust it. IndexedDB stores `Blob`s directly and gets a quota measured in hundreds of megabytes. The cost is that everything becomes asynchronous, which is why the store hydrates once at startup and treats memory as the read path.

**Compression is about quota, not bandwidth.** There is no upload. A phone photo is 3 to 5 MB, so a hundred items would be half a gigabyte. Every image is decoded off the main thread with `createImageBitmap`, downscaled to 1200px on its long edge, and re-encoded as WebP at 0.8, landing around 150 to 250 KB. `QuotaExceededError` is caught and surfaced as a readable message, because a photo that fails to save silently is worse than one that refuses to.

**`imageOrientation: 'from-image'` is not optional.** Phone cameras don't rotate pixels when you hold the phone sideways. They write the sensor data as-is and set an EXIF flag. Without that option you get a library of photographs lying on their side, and it only reproduces on real devices.

**Object URLs are cached at module level, not per component.** `URL.createObjectURL` leaks until revoked, and a scrolling list of thumbnails will happily create thousands. The obvious fix, revoking in an effect cleanup, is wrong here: rows unmount and remount as you scroll, so you'd throw away and re-read the same photo continuously. A `Map` outside React means one URL per photo for the session, released only when the photo is genuinely deleted.

**Print CSS rather than a PDF library.** The export renders as an ordinary route styled for print, and "Save as PDF" calls `window.print()`. Zero bundle cost, correct page-break behaviour for free via `break-inside: avoid`, and the user previews the exact document before committing. The trade-off is a dependency on the browser's print dialog, so the filename can't be set programmatically. `@react-pdf/renderer` would fix that at around 400 KB, which isn't worth it for a document most people export once.

**Money as whole naira integers.** Kobo exist but nothing is priced in them, so there are no minor units and no division anywhere in the app. Adding a second currency later would mean multiplying every stored value by 100, which is exactly what IndexedDB's version-bump migration is for.

**Sync is a file, not a server.** IndexedDB is scoped per origin *and* per device, so a phone and a laptop can't see each other's data. That's the direct consequence of having no backend, not an oversight. Moving an inventory across is a backup file you control. Restore merges rather than replaces, and never deletes; replacing is available but opt-in behind a checkbox, because one wrong click shouldn't be able to wipe an inventory.

**`crypto.getRandomValues` rather than `crypto.randomUUID`.** The convenience wrapper only exists in secure contexts, so it's undefined when testing on a phone over `http://192.168.x.x`. Sixteen random bytes with the version and variant bits set is what it does internally anyway, and the primitive is available everywhere.

**Anything that opens a picker must run before the first `await`.** Mobile browsers only honour a programmatic `.click()` on a file input while the click is still inside a user gesture, and awaiting a save ends it. The "save and photograph next" button is a `<label>` pointing at the input, so the camera opens as the click's default action while the save runs alongside. That's what makes the capture loop work on a phone at all.

**Real-device details that don't show up in a resized browser.** iOS Safari zooms the whole page when you focus an input smaller than 16px and doesn't reliably zoom back, leaving the layout wider than the screen. So touch devices get 16px inputs while pointer devices keep the designed size. Layout padding uses `env(safe-area-inset-*)` so the wordmark clears the Dynamic Island and the floating camera button clears the home indicator.

## Tests

```bash
pnpm test
```

23 tests covering the money helpers and the store selectors: rounding, parsing messy input, the format-and-parse round trip, and the property that the grand total always equals the sum of the room totals. Those are the places where a small refactor breaks something quietly.

Storage and image compression are untested. They'd need IndexedDB and canvas mocks for limited return at this scale, and the bugs that actually appeared there (EXIF orientation, the user-gesture rule) were only reproducible on a real phone.

## Known limitations

- **One device, one inventory.** Cross-device transfer is a manual export and import, by design.
- **Absurdly large values break totals.** A value above JavaScript's safe integer range stops being exact, so totals stop updating and the value can be corrupted by reopening and saving the item. Capping input would fix it. Real household items are nowhere near the threshold, but it's a genuine gap rather than a defended decision.
- **Object URLs are held for the session**, so memory grows with the number of photos viewed. Fine at a few hundred items; thousands would need an LRU cap.
- **Excel on Windows may need the exported CSV unblocked** in file Properties. That's Protected View, not the file.

## What I'd build next

- Cap values at the safe integer boundary and test it
- Room reordering, since `order` exists on the model and nothing uses it yet
- An LRU cap on the object URL cache
