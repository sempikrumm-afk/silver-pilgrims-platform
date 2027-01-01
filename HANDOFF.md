# Silver Pilgrims: handoff notes

Last updated: 1 January 2027. Read this file and `RULES.md` before changing any code.

## Working rules for any AI
1. Read the current code first. Say what you understand and plan before editing.
2. Make small, targeted edits inside existing files. Do not rewrite whole files.
3. Never remove a working feature or function. Check that every function still called is still defined.
4. One change at a time. List the files you changed, then stop for testing.
5. If a rule is missing or marked UNCONFIRMED in `RULES.md`, ask. Do not guess.
6. Only one AI edits the code at a time, starting from the latest GitHub copy.

## The goal
One website that flows together for a Lord of the Rings 5e campaign:
- Character creator and character sheet in the style of D&D Beyond, beautiful and customisable
- Full item inventory
- Atlas map of Middle-earth with points of interest and Journey mechanics
- Combat encounters on maps, with easy mechanics
- Separate player and Lorekeeper sign-ins and views
- Immersive, with rules built in so players save time
- Milestone levelling (no XP), with a schedule that is not fixed

Everything should be recorded once and used everywhere (for example, journey Exhaustion shows on the sheet and applies in combat).

## What exists
Check the code, because it may have changed since these notes.
- Web version: `hub.html`, `create.html`, `sheet.html`, `privacy.html`, and `js/` (`sp-create.js`, `sp-sheet.js`, `sp-backend.js`, `sp-dice.js`, `sp-config.js`, `lotrr-data.js`, `lotrr-rules.js`), plus `apps/`, `packages/`, `supabase/`.
- Earlier atlas prototype, kept separately: `index.html` (Lorekeeper console: map, hex painter, points of interest, Journey Mode, events) and `table.html` (table display). Its journey rules matched the book except that it has no XP (not needed), does not check mounted travel against difficult terrain, does not track stealthy travel, and does not send results to character sheets. Do not delete or overwrite it.

## Recent fix (do not undo)
A revert removed five functions from `js/sp-sheet.js`: `compressImageFile`, `portraitStyleAttr`, `openPortraitModal`, `openItemModal`, `inspectStat`. They were restored and the sheet loads again. The last three were rebuilt and may differ from the originals.

Some info pop-ups still say "not restored yet": HP, Inspiration, Load, Origin, Proficiencies, Saving Throws overview, Senses overview, Skills overview, Shadow, Shadow advantage.

## Latest check (ZIP received 1 January 2027)
- `js/sp-sheet.js` includes the restored functions. In a browser test with a stand-in character and no live database, the sheet loaded with no script errors.
- **Outlines:** the cause was a typo in `sheet.html`, `:body{` instead of `body{`, which stopped the outline colour variables from loading. A corrected `sheet.html` was supplied. If the repository still has `:body{`, change that one line.
- **Layout bug:** in the hit points box, Current, Max and Temp overlap the Heal and Damage buttons (seen at 1280 px width). Not fixed.
- The combat action pills include 2024 actions (Influence, Study, Utilize). The rules base is 2014 unless the Lorekeeper says otherwise.
- Not tested: character creator, hub, logins and saving.

## Virtue audit (`js/lotrr-data.js`, ZIP of 1 January 2027)
- The file lists common, Barding and Bree virtues only. **Dwarf, Elf, Hobbit and Ranger virtues are missing**, which matters at level ups. Dwarf, Elf and Hobbit text is in `RULES.md`; Ranger is not yet supplied.
- The common, Barding and Bree names match the book lists. Descriptions are shortened: compare each with `RULES.md`. For example, Dwarf-Friend omits spending Fellowship to give an attack disadvantage, and The Language of Birds omits magical success on bird checks.
- An earlier AI plan mentioned "King's Men" and "Bree-Land's Best" virtues. Neither is in the supplied lists or this data file. Do not add them without a source.

## Playtesters: please test these (added 1 January 2027)
Test online with two accounts: one player and one Loremaster.

### Loremaster approval
- [ ] As a player, ask to level up (Level Up button). The sheet should stay at the old level and show "waiting for the Loremaster".
- [ ] As the Loremaster, open that hero and press **Approve**. The player should then see the new level.
- [ ] As a player, use Manage Character → Manage Character & Levels → Change My Choices and send it. As the Loremaster, press **Decline**. Nothing on the hero should change.
- [ ] While a request is waiting, take damage or buy gear, then approve. The damage and gear should still be there.

### Fellowship points
- [ ] Add a point to the Shared Fellowship Pool, refresh the page, and check the number stayed.
- [ ] Spend a point, then check a second player's sheet shows the same number.
- [ ] Check the pool does not go below 0.

Report anything that fails with the account used, what you pressed and any message shown.

## Playtest list
Status of each item is unknown. Check the code before working on it.

### Hub and account
- [ ] Confirm-password field on account creation (Rachel)
- [ ] Deleting a character uses an in-site pop-up: type DELETE, then Continue or Cancel (John)
- [ ] Remove the leftover "Miri Goodberry" prompt

### Character creator
- [ ] Stop the "Goodberry" dropdown or suggestion when naming a character (Rachel)
- [ ] Rename "Bardings" to **Men of Dale (Bardings)** (Andrew; decided)
- [ ] Each of the 8 steps explains what the player is choosing and what it means (Rachel)
- [ ] Backgrounds: more lore and what each is good at (Rachel)
- [ ] Matthew Colville dice: 4d6 drop lowest, show all four dice; fix the die that showed 17 on a d6. **Decided: keep pure 4d6 drop lowest.** (Rachel also asked for at least two scores of 16+, which was not adopted.)
- [ ] Do not show Shadow paths on calling cards (Andrew)
- [ ] Skills: explain expertise and what "DEX +3" means (Andrew)
- [ ] Click any skill or tool to see what it does before choosing (Rachel)
- [ ] Virtues: show lore and mechanics, add sub-choices, check against the rules (Andrew). Check against `RULES.md`.
- [ ] Explain how to choose starting equipment (Rachel)

### Character sheet
- [ ] Visible outlines on every box (fix supplied, confirm it is uploaded)
- [ ] Click-to-explain on combat actions (use the 2014 list unless told otherwise)
- [ ] Click-to-explain on armour, weapons, tools and languages
- [ ] Clickable ability cards, with saving throw info separate from rolling

## Known issues to check
- Older React platform stores Fellowship points per character. It should be one shared Company pool.
- The portal has shown "Local Roster". Confirm whether characters are saved in Supabase or only in the browser.
- The sheet has shown backgrounds "Folklorist" and "Burglar / Folklorist", which are not among the backgrounds in `RULES.md`. Check where they come from.
- Layout has run off the right side of the sheet, and action tabs wrapped.

## Keep out of this repository
Lorekeeper campaign secrets (antagonists, spies, act revelations). They belong behind database permissions, not in code or notes that players could read.
