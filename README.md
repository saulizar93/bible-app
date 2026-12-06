# Oneness Study Bible

A bilingual (English / Spanish) parallel Bible with Strong's Greek and Hebrew lexicon, Oneness study notes and info pages. React + Vite, installable as an app (PWA), published on GitHub Pages.

- Project folder (Windows): `C:\dev\bible-app\bible-app`
- Decisions and change history: `docs/AI-LOG.md`
- Rules for AI assistants: `AI-INSTRUCTIONS.md`

All commands below are run from the project folder in a terminal (PowerShell or Command Prompt). On Windows, `python3` may be called `python` or `py`.

---

## 1. Everyday commands

| What                         | Command                                                                                                                    |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Run the app on your computer | `npm run dev`, then open the address it prints (`npm run dev -- --host` to also open it from your phone on the same Wi-Fi) |
| Check that it builds         | `npm run build`                                                                                                            |
| Publish                      | commit and push to `main` (see below)                                                                                      |

### Publishing

Pushing to the `main` branch on GitHub publishes the app automatically (`.github/workflows/deploy.yml` builds it and uploads it to GitHub Pages). It's live a minute or two after the push; you can watch it in the repository's **Actions** tab.

```bash
git add -A
git commit -m "what changed"
git push
```

---

## 2. Where things live

| Folder / file                            | What's in it                                                       |
| ---------------------------------------- | ------------------------------------------------------------------ |
| `public/data/bibles/<bible>/<book>.json` | Bible text, one file per book (1 = Genesis … 66 = Revelation)      |
| `public/data/concord/`                   | Word search by Strong's number (concordance) for each tagged Bible |
| `public/data/strongs/`                   | Greek and Hebrew lexicon                                           |
| `public/data/notes/`                     | Study notes (built from `sources/matthew-commentary-*.txt`)        |
| `public/data/pages/`                     | Info pages of the ☰ menu (`<id>.en.md` / `<id>.es.md`)            |
| `src/js/data.js`                         | List of Bibles shown in the app; how data is stored on the device |
| `public/data/manifest.json`              | Generated data versions (section 6) — commit it with the data      |
| `src/js/pages.js`                        | Order and titles of the info pages in the ☰ menu                  |
| `scripts/`                               | Build and fix scripts                                              |
| `sources/`                               | Original downloaded texts the Bibles were built from               |

### The Bibles

| Code                 | Name                     | Concordance used for word search                                      |
| -------------------- | ------------------------ | --------------------------------------------------------------------- |
| `kjv-strong`         | KJV (TR)                 | its own (`public/data/concord/greek`, `hebrew`)                       |
| `bsb-strong`         | BSB (CT)                 | its own (`concord/bsb-strong`)                                        |
| `msb-strong`         | MSB (MT)                 | its own (`concord/msb-strong`)                                        |
| `lsv-strong`         | LSV (TR)                 | KJV's                                                                 |
| `ylt-strong`         | YLT (TR)                 | KJV's                                                                 |
| `lxx`                | LXX (+KJV NT)            | its own (`concord/lxx`: LXX OT + KJV NT); OT built by `scripts/lxx/build-lxx.py`, NT read from the KJV (`ntFrom`) |
| `drc1750`            | Douay-Rheims             | none (no Strong's)                                                    |
| `rv1909-strong`      | RV1909 (TR)              | its own (`concord/rv1909-strong`)                                     |
| `rvg-strong`         | RVG (TR)                 | RV1909's                                                              |
| `rvo-strong`         | RVO (Reina-Valera-Ojeda) | its own (`concord/rvo-strong`) — **built by a script, see section 4** |
| `torres-amat`        | Torres Amat              | none                                                                  |
| `straubinger-strong` | Straubinger              | its own (`concord/straubinger-strong`)                                |

---

## 3. Editing a Bible's text or Strong's tags by hand

(For the **RVO**, don't edit its files directly — use section 4.)

### The easy way: `scripts/correcciones/correcciones.json` (KJV, BSB, MSB, LSV, YLT, RVG, RV1909, Straubinger)

To fix a Strong's tag or add a translator's note while reading, add it to `scripts/correcciones/correcciones.json` under that Bible, then run:

```bash
python3 scripts/correcciones/aplicar.py
```

```json
"rvg-strong": {
  "etiquetas": {
    "Mateo 5:24": { "reconcíliate primero": "reconcíliate|G1259 primero|G4412" }
  },
  "notas": {
    "Mateo 5:22": { "sin razón": "El texto crítico (CT) omite «sin razón»..." }
  }
}
```

- **etiquetas** (or **tags**): the left side is the words exactly as they read in that Bible (with punctuation); the right side is the same words with `|G####` (or `|H####`) after each word or group. Unmarked words join the next marked word; words after the last mark join the last one; `|-` = no number. The text itself never changes.
- **notas** (or **notes**): the word(s) the note belongs to (`"*"` = end of the verse); it shows as † in the app, labelled "Note" / "Nota" (only the RVO's notes say "Nota del traductor").
- References use the full book name in English or Spanish (`"Matthew 5:24"`, `"Mateo 5:24"`). Other marks on a word, such as `r` (words of Jesus in red), are kept.
- LSV and YLT use the KJV's word search, so an LSV or YLT tag fix changes the word you tap but no search list.
- Parsing and the Greek/Hebrew word are copied from a token with that number in the same verse, or from the KJV.
- The script rebuilds that Bible's word search for you (versions are automatic, section 6). It is safe to run any number of times and prints a `!` line for anything it could not apply.

### What a book file looks like

Each chapter has the plain text of every verse (`v`) and, in tagged Bibles, the same verse split into tokens (`w`). Each token has the words (`t`), the Strong's number (`s`) and, when known, the parsing code (`m`) and the Greek or Hebrew word (`g`). Exodus 32:4 in the RVG:

```json
{ "t": "Y dijeron:", "s": "H559", "m": "HC/Vqw3mp", "g": "וַיֹּאמְרוּ" },
{ "t": "Estos", "s": "H428", "m": "HPdxcp", "g": "אֵלֶּה" },
{ "t": "son tus dioses,", "s": "H430", "m": "HNcmpc/Sp2ms", "g": "אֱלֹהֶיךָ" }
```

### Rules

1. **Keep `v` and `w` matching.** The tokens' `t` joined with single spaces must spell the verse in `v` exactly (same words and punctuation). If you change a word, change it in both places.
2. **To move a tag**, move the words between tokens or change the `s` number. If you change `s`, also fix or delete that token's `m` and `g` (they belong to the old word).
3. **Keep the file valid JSON** — commas between tokens, double quotes. A broken file stops that book from loading. Editors like VS Code underline mistakes.
4. **Every Spanish tagged Bible has its own word search** (RVG since 2026-10-26; LSV uses the KJV's). Rebuild the one for the Bible you changed.

### After a hand edit

1. **Rebuild the word search** if you changed any Strong's number (`s`):

   ```bash
   # KJV (also used by LSV)
   node scripts/build-concordance.mjs public/data/bibles/kjv-strong
   # the others: <bible> and the output folder
   node scripts/build-concordance.mjs public/data/bibles/bsb-strong    public/data/concord/bsb-strong
   node scripts/build-concordance.mjs public/data/bibles/msb-strong    public/data/concord/msb-strong
   node scripts/build-concordance.mjs public/data/bibles/rv1909-strong public/data/concord/rv1909-strong
   node scripts/build-concordance.mjs public/data/bibles/rvg-strong    public/data/concord/rvg-strong
   node scripts/build-concordance.mjs public/data/bibles/rvo-strong    public/data/concord/rvo-strong
   node scripts/build-concordance.mjs public/data/bibles/straubinger-strong public/data/concord/straubinger-strong
   ```

   This also rebuilds that Bible's `renderings.json` (how it translates each number), used by the
   Hebrew & Greek Lexicon. After text-only edits (spelling, a changed word) the concordance is fine,
   but refresh the renderings so the lexicon shows the new wording:

   ```bash
   node scripts/build-lexicon-search.mjs rvo-strong   # one Bible; with no name: all of them + the lexicon index
   ```

   Run `node scripts/build-lexicon-search.mjs` with no name after editing the lexicon's Greek/Hebrew
   words or transliterations (it rewrites `public/data/strongs/index.json`).

   The Greek New Testament (interlinear under a verse, and the lexicon's search by any Greek form,
   e.g. "mia" → εἷς) comes from the King James Textus Receptus (KJTR, Alan Bunning, CNTR, CC BY 4.0,
   https://github.com/Center-for-New-Testament-Restoration/KJTR). To rebuild
   `public/data/strongs/kjtr/` from its `KJTR.tsv`:

   ```bash
   node scripts/build-kjtr.mjs path/to/KJTR-main/KJTR.tsv   # default: ~/Downloads/KJTR-main/KJTR.tsv
   ```

   The Hebrew Old Testament for the same features comes from the Open Scriptures Hebrew Bible
   already in `sources/oshb/wlc` (Westminster Leningrad Codex, CC BY 4.0), converted to KJV verse
   numbers with its `VerseMap.xml`. To rebuild `public/data/strongs/oshb/`:

   ```bash
   node scripts/build-oshb-interlinear.mjs
   ```

   The Septuagint pane (`lxx`) and its Greek interlinear are built together from Brenton's
   English (eBible.org `eng-lxx2012_usfm`) and Rahlfs' Greek (CrossWire SWORD module `LXX`),
   renumbered to the KJV's verses, with Strong's numbers carried onto the English:

   ```bash
   python3 scripts/lxx/build-lxx.py --eng path/to/eng-lxx2012_usfm --greek path/to/LXX
   # re-apply the hand-corrected verses (scripts/lxx/tag-fixes.json, e.g. Ps 22:16 "pierced" = G3736):
   python3 scripts/lxx/apply-tag-fixes.py
   # then its word search (LXX Old Testament + KJV New Testament in one folder):
   mkdir -p /tmp/lxxc && cp public/data/bibles/lxx/*.json /tmp/lxxc/ && \
     for n in $(seq 40 66); do cp public/data/bibles/kjv-strong/$n.json /tmp/lxxc/; done && \
     node scripts/build-concordance.mjs /tmp/lxxc public/data/concord/lxx
   ```

2. Run `npm run dev` or `npm run build` once so `public/data/manifest.json` is updated, and commit it with your change (section 6).
3. Add a line to `docs/AI-LOG.md` saying what you changed and why.

### Fixes that must survive a rebuild

`scripts/fix-strongs.py` holds tag corrections for the Spanish Bibles (for example "Pedro" G1565 → G4074, Mt 16:18 "y" → G2532). Add a rule there instead of hand-editing when the same mistake appears many times, then run:

```bash
python3 scripts/fix-strongs.py
python3 scripts/rvo/transform.py
```

and rebuild the RV1909, RVO and Straubinger word search (above). It's safe to run any number of times.

---

## 4. Updating the RVO (Reina-Valera-Ojeda)

The RVO is **generated**: `scripts/rvo/transform.py` starts every time from the untouched RV1909 copy in `scripts/rvo/backup-original/`, applies all the modernisation rules, then your hand edits, and writes `public/data/bibles/rvo-strong/`. Anything typed directly into `public/data/bibles/rvo-strong/` is **lost the next time the script runs**.

### To change wording or punctuation in a verse

1. Open `scripts/rvo/ediciones-manuales.json` and add a line:

   ```json
   "Mateo 1:23": { "Con nosotros Dios.": "Dios con nosotros." },
   ```

   - The key is the Spanish book name + `chapter:verse` (as the app shows it: `Génesis 1:1`, `1 Corintios 13:4`).
   - The left text is how the verse reads **in the RVO now** (after the rules), the right text is what you want. Use whole words with their punctuation, exactly as they appear.
   - Several changes in one verse go in the same `{ }`, separated by commas.
   - Every line except the last one ends with a comma.
   - Moved words keep their Strong's numbers automatically.
   - To give a word its own Strong's number, add `|number` after it. Words without a mark join the next marked word:

     ```json
     "Mateo 1:1": { "de Jesucristo,": "de Jesús|G2424 el Mesías,|G5547" },
     ```

     gives "de Jesús" → G2424 and "el Mesías," → G5547 (parsing and Greek word copied from the KJV of that verse). Rebuild the RVO word search afterwards.

2. Run the script (about 20 seconds):

   ```bash
   python3 scripts/rvo/transform.py
   ```

3. Read the end of its output. A line starting with **`!`** means an edit didn't match the verse text and was skipped — fix the left-hand text and run it again.
4. Check the verse in the app (`npm run dev`).
5. If you changed words (not just punctuation), rebuild the RVO word search:

   ```bash
   node scripts/build-concordance.mjs public/data/bibles/rvo-strong public/data/concord/rvo-strong
   ```

6. Commit and push (with `public/data/manifest.json`, see section 6).

### To add a translator's note

1. Open `scripts/rvo/notas-traductor.json` and add the verse, the word the note belongs to, and the note:

   ```json
   "Mateo 1:25": { "primogénito;": "El texto crítico (CT) omite «primogénito». Lucas 2:7 contiene «primogénito» y no tiene variante." }
   ```

   - The word must appear exactly as the verse reads **in the RVO** (after your manual edits), with its punctuation. Several words can be given (`"de Jesús"`).
   - Use `"*"` instead of a word for a note about the whole verse (the † goes at the end of the verse).
   - Several notes in one verse go in the same `{ }`, separated by commas.

2. Run `python3 scripts/rvo/transform.py`. A line starting with `!` means the word was not found.
3. Commit and push (with `public/data/manifest.json`, see section 6).

In the app a gold **†** appears after the word (with Strong's on or off); tapping it opens the note under the verse. Tapping the word with Strong's on also shows the note at the top of the Strong's panel.

### To change a Strong's tag in the RVO

Edit the token in `scripts/rvo/backup-original/<book>.json` (the RV1909 wording, same rules as section 3), or add a rule to `scripts/fix-strongs.py`. Then run `python3 scripts/rvo/transform.py` and rebuild the RVO word search.

### To change a rule for the whole Bible

- A name spelling: `scripts/rvo/name_map.json` (`"1909 spelling": "RVO spelling"`).
- Other rules (Jehová → YHWH, mas → pero, enclitic pronouns, …): `scripts/rvo/transform.py`.

Run the script afterwards. Every change it makes is listed for review in `scripts/rvo/changes/`:

- `cambios-por-versiculo.csv` — each changed verse, RV1909 next to RVO
- `cambios-por-palabra.csv` — each changed word, with its rule and Strong's number
- `resumen.csv` — counts per rule

---

## 5. Study notes and info pages

### Study notes (Matthew commentary)

Edit `sources/matthew-commentary-en.txt` or `-es.txt`, then:

```bash
node scripts/build-notes.mjs sources/matthew-commentary-en.txt en MAT
node scripts/build-notes.mjs sources/matthew-commentary-es.txt es MAT
```

then commit (with `public/data/manifest.json`, see section 6).

### Info pages (☰ menu)

- Edit the text in `public/data/pages/<id>.en.md` and `<id>.es.md`. You can edit these by hand; the supported Markdown is listed at the top of `src/components/InfoPanel/InfoPanel.jsx`.
- To add a page or change its position or title, edit `src/js/pages.js`.
- No version number to raise: installed apps pick up page changes on their own.
- "Questions for Trinitarians" is generated — see `AI-INSTRUCTIONS.md`.

---

## 6. Data versions (automatic)

Phones and installed apps keep the Bible chapters, notes and lexicon they have loaded or downloaded. `scripts/build-manifest.mjs` writes `public/data/manifest.json` with a short fingerprint (hash) of every data file and a version number for every pack (each Bible, each set of notes, the lexicon, each concordance). It runs by itself before `npm run dev` and `npm run build`.

- The app stores each file under its fingerprint. When a file changes, the app downloads just that file the next time it is needed, and deletes the old copy once the new one is stored. Files that did not change are never downloaded again.
- Offline, if the new copy of a file isn't on the phone yet, the app shows the old one until it can update.
- A pack's version number (shown on the Download page, and for the notes under each chapter) goes up by 1 only when one of its files changed. A downloaded pack shows "Update available" when any of its files changed; "Update" fetches only the changed files.
- **Commit `public/data/manifest.json` together with the data**, so the version numbers stay in step with what you publish. `node scripts/build-manifest.mjs --reset` starts every pack again at version 1.
- During `npm run dev` the app always reads the files themselves (no saved copies), so your edits show right away.
- The only version still raised by hand is `SHELL_VERSION` in `public/sw.js`, when the offline app shell itself changes.

---

## 7. Rebuilding a Bible from its sources (rarely needed)

Rebuilding regenerates a Bible from the files in `sources/` and **erases every hand edit and later fix** in that Bible. Several steps were applied on top of the first build (parsing codes, Hebrew from the Open Scriptures Hebrew Bible, the tag transfer to RVG/Straubinger/LSV, `fix-strongs.py`); each is described with its command in `docs/AI-LOG.md`. Read those entries — or ask an AI assistant to — before rebuilding, and back up the folder first.

Main scripts:

| Script                                                          | Builds                                                                   |
| --------------------------------------------------------------- | ------------------------------------------------------------------------ |
| `scripts/build-sword-bible.mjs`                                 | A tagged Bible from a SWORD module (KJV, RV1909, BSB)                    |
| `scripts/build-msb-strong.mjs`                                  | MSB with Strong's                                                        |
| `scripts/build-bibles.mjs`                                      | An untagged Bible from USFM files                                        |
| `scripts/add-morph-from-kjv.mjs`                                | Copies Greek parsing from the KJV onto another tagged Bible              |
| `scripts/oshb/apply-oshb.mjs`                                   | Hebrew parsing from the Open Scriptures Hebrew Bible                     |
| `scripts/rvg-strong/transfer.mjs`                               | Copies Strong's tags from one Bible onto another (RVG, Straubinger, LSV, YLT) |
| `scripts/fix-strongs.py`                                        | Tag corrections for the Spanish Bibles                                   |
| `scripts/rvo/transform.py`                                      | The RVO                                                                  |
| `scripts/build-concordance.mjs`                                 | Word search for a tagged Bible                                           |
| `scripts/build-strongs-hebrew.mjs`, `build-strongs-lexicon.mjs` | The lexicon                                                              |
| `scripts/build-notes.mjs`                                       | Study notes                                                              |

### Licences

Check a source's licence before publishing a Bible built from it. The RVG module is CC BY-NC-ND (non-commercial, no derivatives), and the RV1909 Strong's tagging is distributed with permission to CrossWire; see `docs/AI-LOG.md` (RV1909 con Strong) and the copyright lines in `src/js/data.js`.

The reading fonts Oswald and Comic Relief (`src/assets/fonts`, loaded by `src/fonts.css`) are under the SIL Open Font License; their licence files are kept next to them.
