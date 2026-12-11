# Maintaining the List Builder

Army list builder for **Syrrhēxis: Ancient Battles**. Pick an army and game size, add units, and get a printable list with armor, health breaks, Unit Strength and Army Morale.

It is a static website: plain HTML, CSS and JavaScript, with no server, database or build step.

## Files

| Path | What it is |
|---|---|
| `index.html` | The page |
| `css/style.css` | Styles, including the print layout |
| `data/armies.js` | All army profiles, points, options and characters. **This is the file you edit when points change.** |
| `js/rules.js` | Rules text shown on the list sheet (special rules, character abilities, unit types) |
| `js/quickref.js` | The two-page Quick Reference printed after the list. Update it when the rulebook or a ruling changes |
| `js/calc.js` | Calculations: points, armor, health breaks, Unit Strength, Army Morale |
| `js/app.js` | The interface |
| `.nojekyll` | Tells GitHub Pages to serve the files as they are |

## Try it locally

Double-click `index.html`. It works straight from your computer, no install needed.

## Publish on GitHub Pages (free)

1. Create a free account at github.com.
2. Click **New repository**, name it (for example `nhb-list-builder`), set it to **Public**, and create it.
3. On the new repository page, click **uploading an existing file**. Drag in everything inside this folder (not the folder itself), including `.nojekyll`, then click **Commit changes**.
   - Your computer may hide `.nojekyll` because its name starts with a dot. The site still works without it.
4. Go to **Settings → Pages**. Under **Build and deployment**, set Source to **Deploy from a branch**, Branch to **main**, folder **/ (root)**, and click **Save**.
5. After a minute or two the page shows your site address, usually `https://YOUR-USERNAME.github.io/nhb-list-builder/`.

### Your own domain (optional)

Buy a domain from any registrar, then in **Settings → Pages → Custom domain** enter it (for example `builder.neohistoricalbattles.com`) and follow GitHub's DNS instructions.

## Updating points or units

1. Open `data/armies.js` in any text editor (on GitHub you can click the file, then the pencil icon).
2. Change the values. Each unit looks like this:

```js
{
  "id": "hattian-infantry",          // unique, no spaces
  "name": "Karaš Ḫatti",
  "type": "Warrior",                 // Warrior, Light Warrior, Skirmishing Warrior, Cavalry, Light Cavalry,
                                     // Skirmishing Cavalry, Chariot, Elephant, Light Warmachine
  "move": 6, "training": 5,
  "points": 12,                      // per model; null shows the unit as TBD
  "comps": [[4,4],[3,4]],            // Closed Order: [ranks, files] choices
  // "range": [8,12],                // Open Order: min and max models instead of comps
  "equip": ["Šukur"], "gear": ["Gír"],
  "body": null, "shield": null,      // armor names, e.g. "Light Armor", "Shield"
  "opts": [ ... ],                   // weapon swaps ("swap"), unit-wide upgrades ("add"),
                                     // an "add" can carry "unlessWeapon" or "ifWeapon" to block or require a weapon,
                                     // per-model options for Mixed Units ("count")
  "chars": [ {"one": [["Lead Captain", 3], ["Standard Bearer", 8]]} ],
                                     // add "req": true for "must take"
  "rules": [],                       // special rule names from the rulebook
  "weapons": { "Šukur": ["9","5","6","Reach (1)"] }   // Length/Range, Accuracy, Strength, Ability
}
```

3. Save (or **Commit changes** on GitHub). The live site updates within a minute or two.

Keep the first line of `data/armies.js` (`window.NHB_DATA = `) and the final `;` as they are. If the page goes blank after an edit, a comma or bracket is usually missing.

## Versions

The current version is in `data/armies.js` under `meta.version`, and changes are listed in `CHANGELOG.md`. To release a new version:

1. Change `meta.version` (and `meta.synced` if profiles changed) in `data/armies.js`.
2. In `index.html`, change every `?v=...` to the new number so browsers load the new files instead of cached ones.
3. Add an entry at the top of `CHANGELOG.md`.
4. Commit with a message starting with the version, e.g. `Version 0.2.1: ...`.
5. Optional: on GitHub, open **Releases → Draft a new release**, type the tag (e.g. `v0.2.1`), target `main`, and paste the changelog entry. This bookmarks that exact version so it can be downloaded or restored later.

## Notes

- Saved lists are stored in each player's own browser. They are not shared between people or devices.
- Rules text in `js/rules.js` is condensed from the Syrrhēxis: Ancient Battles rulebook. Update it when the rulebook changes.
- After changing the digital table's layout or CSS (`table/`), run `python tools/layout-check.py`: it opens the table at desktop, tablet and phone sizes and fails if the page scrolls sideways, a top-bar control is off screen or the board is too small. It needs Playwright (`pip install playwright`, then `python -m playwright install chromium`). Screenshots go to `tools/layout-check-out/`. See `table/LAYOUT-PLAN.md`.
- The rulebook source is `rulebook/src` (one HTML file per chapter); build the PDF with `python3 tools/rulebook-pdf/build.py`. The Google Doc is retired. See `tools/rulebook-pdf/README.md`.
- Design convention: no weapon goes below Accuracy 3, even with a penalty for a clumsy or specialised weapon.
- Design convention: Training is morale, preparation and resistance to fear (Army Morale, Break, Fear and Rally tests). It does not set weapon Accuracy; the two can differ.
