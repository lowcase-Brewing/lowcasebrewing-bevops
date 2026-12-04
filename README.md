# lowcase Brewing / BevOps

The source for [bevops.lowcasebrewing.com](https://bevops.lowcasebrewing.com): an introduction to BevOps, a brewing resources collection, and the BevOps Handbook.

## Site structure

- `index.html` — homepage and short manifesto.
- `resources/index.md` — annotated brewing tools and references.
- `handbook/index.md` — the original handbook overview and chapter index.
- `docs/` — existing handbook chapters, retaining their `.html` URLs.
- `_includes/` and `_layouts/` — shared navigation, footer, and page structure.
- `assets/main.scss` — shared styles; `assets/media/` contains the existing BevOps logo.

## Preview locally

Use a current Ruby installation with Bundler. The Gemfile matches the Jekyll and Minima versions used by GitHub Pages.

```sh
bundle install
bundle exec jekyll serve --host 127.0.0.1 --port 4000
```

Open <http://127.0.0.1:4000/>. Jekyll rebuilds when content changes; refresh the browser to see updates. Restart the server after changing `_config.yml`.

For a build without a server:

```sh
bundle exec jekyll build
```

Check the homepage, resources page, handbook index, and a handbook chapter at desktop and phone widths before merging. Confirm keyboard navigation and links back to the main lowcase site.

## Editing content

Keep resource descriptions specific and honest about what we've used versus what we're exploring. Link to original sources. Recheck external tools' access requirements when updating their entries.

The complete handbook introduction previously shown on the homepage is preserved in `handbook/index.md`. Existing chapter content remains in `docs/`; YAML front matter supplies layout and page titles.

`README copy.md` is a local working copy excluded from publication. It is not the homepage or handbook source.

Local changes and preview builds do not publish the site. Merge only after review; publishing remains with the repository's existing GitHub Pages configuration.

## Brew-day notebook prototype

The local feature at `/brew-day/` is a beer-agnostic, browser-only batch checklist. New batches start with blank details (including date), targets, actuals, ingredients, additions, and yeast. Its optional stages cover setup, mash rests, pre-boil measurements, boil, and chill/transfer/pitch. Use the steps that apply to the brewer's process; record extra rests and deviations in the notes. It is a recording aid, not a recipe calculator.

Setup includes a grain bill/fermentables field and separate notes for water treatment and substitutions. The boil section has space for the brewer's own hop schedule and other additions, including amounts and timing. No equipment, quantities, rest temperatures, boil durations, or yeast strains are prescribed.

- `assets/brew-day-core.mjs` defines the generic checklist, versioned batch-file schema, import validation, and storage writer.
- `assets/brew-day.mjs` builds the form, autosaves input, handles file actions, and builds a separate print record with all entered text.
- `assets/brew-day.css` contains screen and print styles.

One active draft is saved under `bevops.brew-day.v1` in localStorage. Storage is scoped to browser, device, and origin (including the local preview port). There is no server submission, user account, analytics, or cloud sync. Once loaded, the notebook can keep working without connectivity; reopening/reloading still requires access to the site. No service worker is installed.

Export creates a version-4 `.bevops.json` batch file. Existing version-1 Punkin’ Monkey and version-2/3 generic drafts/exports are migrated when opened, preserving recorded values, checks, notes, and original checklist wording. Newly introduced fields start blank and no dates or N/A decisions are inferred. Version-2 and later files snapshot checklist labels so historical records retain their meaning when wording evolves. The storage key is deliberately retained for migration. To start blank instead of restoring an existing record, choose **New batch** after exporting anything you want to keep. Import validates its version, template, field names/types, size, and date/time fields before asking to replace the draft. New batch also asks before replacing the draft. Invalid stored data is retained for a recovery download; blocked or full storage produces an explicit unsaved status. A change from another tab pauses autosave so stale tabs cannot silently overwrite newer work. Export before switching batches, clearing browser data, or closing a private window.

Use **Print / PDF**, then the browser's print dialog to print or save as PDF. The print stylesheet includes checked and unchecked steps, targets, actuals, metadata, and full notes rather than clipped input controls. Export JSON as well if you want to edit the record later.


### Small workflow accommodations

- Each step has an explicit N/A toggle. N/A steps cannot also be checked, are excluded from the applicable-step count, and print as `[N/A]`. Clearing N/A makes the unchecked step available again. Steps stay visible; the Brew Method dropdown only records a choice and does not change any steps, measurements, or N/A states.
- Optional top-up-water target/actual volumes appear before final fermenter volume and OG. Record final volume/OG after any top-up and mixing. The boil section also includes a whirlpool/hop-stand temperature target/actual pair.
- Each stage has separate start/finish dates and times for overnight or multi-day brewing. Dates are optional and blank by default. Historical time-only values are retained; printouts explicitly say when a date or time was not recorded.
- Measurement fields are explicitly US gallons, °F, SG, and minutes. No unit conversions are performed. Include units with ingredient amounts. Dates/times are local and not converted between timezones. The same unit statement appears in printouts.

Brew Method offers static choices for multi-vessel all-grain, BIAB, all-in-one all-grain, partial mash, extract with steeping grains, extract only, no-boil/prepared wort, and other/hybrid methods. New batches leave it unselected. Use notes to describe another approach. Earlier free-text equipment values are retained in the file and shown on screen and in print as previous equipment; they are not automatically mapped to a method.

### Current limitations

This remains a brew-day record for one wort and one fermenter. Kettle souring (including souring holds, culture/pH records, and repeated boil/chill phases) and split batches require process-specific records. Additional mash rests can be recorded in notes. Dry hopping, fermentation additions, and conditioning are handed off in notes rather than tracked as a fermentation schedule. Test the prototype on a real brew day before adding method-driven checklists.

### Prototype checks

```sh
node --test tests/brew-day-core.test.mjs
bundle exec jekyll build
bundle exec jekyll serve --host 127.0.0.1 --port 4000
```

Open `http://127.0.0.1:4000/brew-day/`. Enter values and check steps, reload to verify restoration, export a batch, start a new batch, and import the file. Try malformed and incompatible files; they must leave the draft untouched. Check long notes in Print / PDF and test narrow phone widths. Review storage failure and multi-tab behavior before any public launch of this prototype.


## DME addition calculator prototype

The browser-only tool at `/dme/` estimates an unhopped dry malt extract addition from measured, unfermented wort and a **planned final kettle volume before transfer losses**. It links from Brewing resources and the Brew-day notebook. This is a first pass for local review, not a production release.

- `assets/dme-core.mjs` validates inputs, converts liters to US gallons, balances point-gallons, and formats a Notebook note.
- `assets/dme.mjs` handles the form, product presets, unit switching, accessible validation, results, math explanation, clipboard fallback, and printing.
- `assets/dme.css` provides responsive and print styles matching the existing site.
- `tests/dme-core.test.mjs` checks the extract balance, metric equivalence, concentration/no-addition cases, custom yield, validation, and exported note.

Use cooled-equivalent volumes and SG from a cooled/corrected sample. There is no automatic hydrometer or thermal-volume correction. The final kettle volume must already account for remaining boil-off, DME solution volume and any added slurry/top-up water. The calculation assumes measured extract is retained through the remaining boil/additions. It does not apply mash efficiency to DME or predict FG, ABV, IBU, or a water plan.

`DME lb = max(0, [final kettle US gal × target gravity points − measured US gal × measured gravity points] ÷ DME PPG)`

For 5.9 US gal at 1.038, targeting 5.5 US gal at 1.106 and 45 PPG: `(583 − 224.2) / 45 = 7.9733 lb` (approximately 3.62 kg). Generic DME defaults to an estimated 45 PPG. Briess Golden Light, Pilsen Light, Sparkling Amber and Traditional Dark presets derive approximately 45 PPG from the manufacturer's usage tables (1.11 lb per US gal at 1.050); product links appear beside the preset. These are typical planning values, not guaranteed lot analyses. Custom yield remains editable. Color is not used to infer yield or fermentability. US/metric switching converts entered volumes instead of relabeling their numbers.

**Copy notebook note** copies a clearly labeled planned addition with room for actuals; paste it into the existing Notebook's Pre-boil notes. The calculator does not read or change Notebook drafts, exports, or storage. Clipboard failure exposes selectable text. Print/PDF includes the input assumptions and calculation note. There is no calculator persistence, account, analytics, or network submission; reload clears the form. Sources open in a new tab.

Checks:

```sh
node --test tests/*.test.mjs
bundle exec jekyll build
```

Preview `/dme/` at desktop and phone widths. Try the example, custom yield, liters, empty/invalid inputs, a target already met/exceeded, changing inputs after calculating, copying (including clipboard denial), and Print/PDF. Confirm the Notebook still saves/exports as before. Keep the existing draft backed up when testing the Notebook.


## Target IBU hop planner prototype

The local tool at `/ibu/` works backward from a target bitterness. **Plan one addition** calculates one boiled hop dose. **Finish my bittering addition** holds up to eight other boil additions fixed, subtracts their estimated IBUs, and solves the selected bittering addition. Fixed additions that meet/exceed the target produce zero additional hops; an exceeded target is clearly reported rather than silently treated as achieved.

- `assets/ibu-core.mjs` contains input validation, Tinseth utilization, forward/inverse bitterness math, package grouping and note formatting.
- `assets/ibu.mjs` manages the accessible form, dynamic additions, US/metric conversions, validation, stale results, copy fallback and printing.
- `assets/ibu.css` provides isolated responsive and print styles.
- `tests/ibu-core.test.mjs` checks reference utilization, round trips, physical unit equivalence, gravity assumptions, remaining-IBU budgeting, target exceeded/met, shopping groups/package boundaries, invalid inputs and note contents.

Use cooled-equivalent **pre- and post-boil kettle volumes before transfer losses**. The model assumes all extract is present from the start and steady volume loss. It estimates pre-boil gravity from target OG and volume conservation, then feeds gravity at the midpoint of the two volumes to every addition. This is a single-gravity approximation, not a time-integrated or per-addition gravity model. Pre-boil volume must be at least post-boil volume. Concentrated boils with dilution, top-up water and late sugar/extract additions are outside this first version.

`boil SG = 1 + (OG − 1) × post-boil liters ÷ [(pre-boil liters + post-boil liters) ÷ 2]`

`U = 1.65 × 0.000125^(boil SG − 1) × [1 − exp(−0.04 × minutes)] ÷ 4.15 × form factor`

`IBU = grams × (AA% ÷ 100) × U × 1,000 ÷ post-boil liters`

`calculated grams = max(0, target IBU − fixed IBU) × post-boil liters ÷ [(AA% ÷ 100) × U × 1,000]`

Standard pellets use a conventional 1.10 factor; whole cones use 1.00. Supported inputs are 0–150 target IBU, 1.000–1.200 target OG, 0.1–30% AA and 1–180 boil minutes. Flameout, whirlpool, hop stands, dry hopping, first-wort hopping, extracts/concentrated hops, altitude, hop age, pH, chilling time, fermentation losses and equipment-specific utilization are not modeled. Calculated bitterness is a planning estimate, not a guarantee of measured IBU or perceived bitterness. References and assumptions are visible on the page.

One editable package size applies to the shopping list, with no inventory assumed. Explicitly named hops are pooled only if name (case-insensitive), AA and form match; unnamed additions remain separate. Packages are rounded up after grouping. The brewing dose remains separate from the purchased amount. Re-enter the actual lot AA% and recalculate before brewing.

US/metric switches convert pre/post volumes, fixed hop weights and package size rather than relabeling values. Results and notes are invalidated when inputs, modes or rows change. Inputs are tab-local: the planner adds no persistence, account, fetch requests or analytics events. Existing site analytics are unchanged. Copy/print includes assumptions, the complete schedule, shopping list and room for actuals; clipboard denial exposes selectable text. The tool does not access or alter Brew-day notebook storage or exports.

Checks:

```sh
node --test tests/*.test.mjs
bundle exec jekyll build
```

Preview `/ibu/` at desktop and phone widths. Use **Try an example** in both modes; check add/remove, exact/exceeded targets, invalid/blank fields, US/metric conversion, matching-hop shopping groups, stale results, copy fallback and Print/PDF. Refresh clears the form. Local review only; nothing is published by these changes.
