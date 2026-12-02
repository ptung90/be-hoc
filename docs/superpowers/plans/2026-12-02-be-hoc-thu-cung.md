# Bé Học round 2 (pets, Vietnamese money, family sync) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give children a reason to come back. A correct answer earns Vietnamese money. The child buys food at a shop by counting banknotes, and feeds a pet that hatches and grows. Everything stays the same across the family's 3 devices.

**Architecture:**
- **Pure core, unit-tested first:** money (`src/money/`) and pet (`src/pet/`).
- **Store v2:** each child is one JSON document. Every change is a list of `Op`s, each either `set` (last write wins) or `inc` (a counter). The ops are applied to a local mirror, saved to localStorage, and also sent to an optional `Remote`.
- **Remote:** a small interface. The real implementation is Firestore, loaded lazily. Tests use an in-memory fake that simulates several devices.
- **Screens:** new screens (home, shop, parent area, join link) follow the existing screen pattern (`render*(root, deps, route)`), and reuse `makeDraggable`, `el()`, speech and clips.

**Tech Stack:**
- Existing: Vite 8, TypeScript 7, vitest 5 + jsdom.
- New runtime dependencies: `firebase@^13.4.0` (dynamic import only) and `qrcode-generator@^2.0.4`.

**Spec:** `docs/superpowers/specs/2026-12-02-be-hoc-thu-cung-design.md` (Vietnamese). Section numbers (§) below refer to it. The round-1 spec and plan describe the existing app.

## Global Constraints

- All round-1 constraints still hold. In short:
  - Project root `D:\github\be-hoc`, branch `main`, npm, LF everywhere (`tests/eol.test.ts`).
  - Commit with: `git -c user.email=9713728+ptung90@users.noreply.github.com -c user.name=ptung90 commit -m "type: description"`. Never put the user's work email anywhere.
  - Use real `<button>`/`<input>`, never canvas UI.
  - Mouse and keyboard first. iPad Safari must stay fully playable by touch, including every drag, which also needs a tap alternative.
  - Font Baloo 2. Tokens: `--bg #fff8ec`, `--ink #2b2140`, `--accent #ff7a45`.
  - Home and shop screens fit 1024×768 and iPad without page scroll.
- The child is addressed as "bé". UI text is short Vietnamese. Every sentence the app speaks comes from `src/voice/phrases.ts` (`allPhrases()`), so it can be pre-recorded.
- Never punish (§2): pets never get sick, die, leave or lose progress. Money only ever comes from first-try-correct answers in a **completed** round.
- Money values are integers in đồng and multiples of 1.000. The denominations are exactly 1.000, 2.000, 5.000 and 10.000.
- The app must work fully with **no Firebase config** (local-only). Nothing outside `src/sync/firestore-remote.ts` imports `firebase`, and that file is loaded only with `import()`.
- Only the child's nickname, emoji avatar and play data go to the cloud. No email, date of birth or photo (§3).
- Banknotes are stylised SVG with no portrait, emblem or serial number (§5.7).
- Do not push or deploy until the final task's checks pass.
- `src/sync/firebase-config.ts` exports `null` until the user sends a config. Never create a Firebase project or account for the user.

## Review Focus

1. **Two devices change counters at the same time, or one is offline:** wallet, basket, meals and growth must add up, never overwrite each other. Test in Task 9: `offline earnings from two devices add up`.
2. **The day changes while the home screen is open** (for example the child feeds at 23:59 and again at 00:01): meals must count against the day of each feed, not the day the screen opened. Test in Task 6: `meal count uses the day of each feed`.
3. **Double click on "Trả tiền", or two quick feeds:** the purchase or meal must not happen twice. Tests: Task 8 `double click on pay buys once`, Task 6 `a meal cannot be given twice while the pet is eating`.
4. **The child leaves mid-round or plays "Chơi lại":** pay only for completed rounds, and only once per round. Test in Task 7: `leaving mid-round earns nothing`.
5. **A child is deleted while another device is offline and later sends counter increments:** the child must stay hidden everywhere. Test in Task 9: `late increments do not bring a deleted child back`.

---

## File Structure

```
src/money/notes.ts        denominations, Notes counts, fewestNotes, pay, earnings, formatMoney
src/money/draw.ts         noteEl(denom): stylised banknote element
src/pet/config.ts         SPECIES, PET_NAMES, FOODS, MEALS_PER_DAY, STAGE_AT
src/pet/pet.ts            Pet type, growthPoints, stageOf, mealsToNext, activePet, freeSpecies, freeNames, dayKey
src/pet/draw.ts           petSvg(species, stage, mood), eggSvg(species)
src/sync/ops.ts           Op type, applyOps, ChildDoc type, emptyDoc
src/sync/remote.ts        Remote + RemoteFactory interfaces
src/sync/family.ts        makeCode/formatCode/parseCode, docToOps, mergePlan, createFamily, joinFamily, saved family code
src/sync/firebase-config.ts   FIREBASE_CONFIG (null until the user sends one)
src/sync/firestore-remote.ts  firestoreRemote(config): RemoteFactory (lazy firebase)
src/store.ts              v2 store (modified)
src/router.ts             + home, shop, parent, join routes (modified)
src/ui.ts                 + wallet chip in rightSide, Deps.today (modified)
src/screens/home.ts       pet home: egg pick, name pick, hatch, feed, meals, growth
src/screens/shop.ts       Tiệm cô Lan
src/screens/parent.ts     parent area: delete child, family create/join, code + QR
src/screens/join.ts       #/gia-dinh/<code> link handler
src/screens/play.ts       earnings, hatch-pending, new result buttons (modified)
src/screens/children.ts   → home, hold-to-open ⚙️ (modified)
src/screens/edit-person.ts  Xoá removed (modified)
src/screens/menu.ts       grades back → home (modified)
src/voice/phrases.ts      new sentences (modified)
src/main.ts               new routes, sync boot, quiet re-render on remote change (modified)
src/styles.css            home, shop, notes, pets, parent (modified)
firestore.rules, docs/firebase-setup.md
tests/money.test.ts, pet.test.ts, draw.test.ts, store.test.ts (modified), phrases.test.ts (modified),
tests/home.test.ts, play.test.ts (modified), shop.test.ts, mem-remote.ts, sync.test.ts, parent.test.ts, router.test.ts (modified)
```

---

### Task 1: Money core

**Files:**
- Create: `src/money/notes.ts`
- Test: `tests/money.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export const DENOMS = [10000, 5000, 2000, 1000] as const;
  export type Denom = (typeof DENOMS)[number];
  export type Notes = Record<Denom, number>;            // count of each banknote
  export const NO_NOTES: Notes;                          // all zeros (frozen)
  export function total(n: Notes): number;
  export function fewestNotes(amount: number): Notes;    // greedy, amount ≥ 0, multiple of 1000
  export function addNotes(a: Notes, b: Notes): Notes;
  export function subNotes(a: Notes, b: Notes): Notes;   // may go negative (sync), see clampNotes
  export function clampNotes(n: Notes): Notes;           // negatives → 0
  export function notesList(n: Notes): Denom[];          // one entry per note, largest first
  export type PayResult = { kind: "short"; missing: number } | { kind: "ok"; change: Notes };
  export function pay(price: number, given: Notes): PayResult;  // change = fewestNotes(total−price)
  export function canAdd(price: number, tray: Notes): boolean;  // total(tray) < price
  export const EARN_PER_ANSWER = 1000;
  export function earnings(firstTryCorrect: number): number;    // × 1000
  export function formatMoney(amount: number): string;          // 8000 → "8.000đ"
  ```

- [ ] **Step 1: Write the failing tests** in `tests/money.test.ts`:
  - `fewestNotes uses the fewest banknotes`: `fewestNotes(8000)` → `{10000:0, 5000:1, 2000:1, 1000:1}`; `fewestNotes(19000)` → `{10000:1, 5000:1, 2000:2, 1000:0}`; `fewestNotes(0)` equals `NO_NOTES`.
  - `total, add, sub and clamp`: `total(fewestNotes(17000)) === 17000`; `subNotes({…1000:1}, {…1000:2})[1000] === -1`; `clampNotes` of that is `0`.
  - `notesList lists every note largest first`: `notesList(fewestNotes(8000))` → `[5000, 2000, 1000]`.
  - `pay: exact, short, change`:
    - `pay(7000, {5000:1, 2000:1})` → `{kind:"ok", change: NO_NOTES}`.
    - `pay(7000, {5000:1})` → `{kind:"short", missing: 2000}`.
    - `pay(7000, {10000:1})` → ok with change `{2000:1, 1000:1}`.
  - `canAdd stops once the tray covers the price`: `canAdd(7000, {5000:1})` is true; `canAdd(7000, {5000:1, 2000:1})` is false.
  - `earnings and formatMoney`: `earnings(8) === 8000`; `formatMoney(8000) === "8.000đ"`, `formatMoney(10000) === "10.000đ"`, `formatMoney(0) === "0đ"`.
- [ ] **Step 2: Run it and watch it fail.** `npx vitest run tests/money.test.ts`. Expected: FAIL, the module is missing.
- [ ] **Step 3: Implement `src/money/notes.ts`** per the interface. All functions are pure and return new objects. `formatMoney` uses a `.` thousands separator; do not use `toLocaleString`, so output is identical across environments.
- [ ] **Step 4: Run it.** `npx vitest run tests/money.test.ts`. Expected: PASS.
- [ ] **Step 5: Commit:** `feat: money core (banknotes, change, earnings)`.

### Task 2: Pet core and config

**Files:**
- Create: `src/pet/config.ts`, `src/pet/pet.ts`
- Test: `tests/pet.test.ts`

**Interfaces:**
- Produces (`config.ts`):
  ```ts
  export type Species = "meo" | "cun" | "khung-long";
  export const SPECIES: { id: Species; title: string }[];  // titles "mèo", "cún", "khủng long", in that order
  export const PET_NAMES = ["Bông", "Mướp", "Đốm", "Mít", "Na", "Bi", "Kem", "Xoài"] as const;
  export type FoodId = "ca-rot" | "tao" | "chuoi" | "sua" | "banh" | "com-nam" | "ca" | "dui-ga";
  export const FOODS: { id: FoodId; name: string; icon: string; price: number }[];
  //  cà rốt 🥕 1000, táo 🍎 2000, chuối 🍌 3000, sữa 🥛 4000, bánh 🍰 5000, cơm nắm 🍙 6000, cá 🐟 7000, đùi gà 🍗 9000 (§5.5)
  export const MEALS_PER_DAY = 3;
  export const STAGE_AT = { young: 15, adult: 50 };           // cumulative growth points (§5.3)
  export const findFood: (id: FoodId) => (typeof FOODS)[number];
  ```
- Produces (`pet.ts`):
  ```ts
  export type Pet = { id: string; species: Species; name: string; growth: number; hatched: boolean; hatchPending: boolean; born: number };
  export type Stage = "egg" | "baby" | "young" | "adult";
  export function growthPoints(price: number): 1 | 2 | 3;   // ≤3000 → 1, ≤6000 → 2, else 3
  export function stageOf(p: Pet): Stage;                    // !hatched → egg; ≥50 adult; ≥15 young; else baby
  export function mealsToNext(p: Pet): number | null;        // ceil((next − growth) / 2); null for egg and adult
  export function activePet(pets: Pet[]): Pet | undefined;  // earliest-born pet that is not adult
  export function freeSpecies(pets: Pet[]): Species[];       // SPECIES order, minus owned
  export function freeNames(pets: Pet[]): string[];          // PET_NAMES minus names in use
  export function dayKey(d: Date): string;                   // local date "YYYY-MM-DD"
  ```

- [ ] **Step 1: Write the failing tests** in `tests/pet.test.ts`:
  - `growth points by price tier`: 1000 → 1, 3000 → 1, 4000 → 2, 6000 → 2, 7000 → 3, 9000 → 3.
  - `stage follows hatching and growth`: unhatched (growth 0) → `"egg"`; hatched with growth 0, 14, 15, 49, 50 → `baby`, `baby`, `young`, `young`, `adult`.
  - `meals to the next stage`: hatched growth 0 → 8; growth 14 → 1; growth 15 → 18; adult → null; egg → null.
  - `the active pet is the oldest one still growing`: a list with an adult (born 1), a baby (born 2) and an egg (born 3) gives the baby. All adult gives `undefined`.
  - `free species and names`: owning a "meo" named "Bông" gives `freeSpecies` `["cun", "khung-long"]`, and `freeNames` has 7 entries without "Bông".
  - `dayKey is the local calendar day`: `dayKey(new Date(2026, 11, 2, 23, 59))` → `"2026-12-02"`; `dayKey(new Date(2026, 11, 3, 0, 1))` → `"2026-12-03"`.
  - `foods match the spec`: 8 foods, prices `[1000, 2000, 3000, 4000, 5000, 6000, 7000, 9000]`.
- [ ] **Step 2: Run it and watch it fail.** `npx vitest run tests/pet.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** `config.ts` and `pet.ts`.
- [ ] **Step 4: Run it.** Expected: PASS.
- [ ] **Step 5: Commit:** `feat: pet core (species, foods, growth stages, day key)`.

### Task 3: Store v2 (ops, wallet, basket, meals, pets, migration)

**Files:**
- Create: `src/sync/ops.ts`
- Modify: `src/store.ts`
- Test: `tests/store.test.ts` (extend and update), `tests/ops.test.ts`

**Interfaces:**
- Consumes: `Notes`, `Denom`, `addNotes`, `clampNotes`, `NO_NOTES` (Task 1); `Pet`, `Species`, `FoodId`, `FOODS`, `growthPoints`, `findFood` (Task 2).
- Produces (`ops.ts`):
  ```ts
  export type ChildDoc = {
    id: string; name: string; avatar: string; created: number; deleted?: number;
    progress: Record<string, Record<string, FactProgress>>;      // lessonId → factKey → progress
    records: Record<string, Partial<Record<GameId, number>>>;
    wallet: Record<string, number>;   // String(denom) → count (counter)
    basket: Record<string, number>;   // FoodId → count (counter)
    meals: Record<string, number>;    // dayKey → meals given that day (counter)
    pets: Record<string, Pet>;        // Pet.growth is a counter, other fields are set
  };
  export type Op = { kind: "set"; path: string[]; value: unknown } | { kind: "inc"; path: string[]; by: number };
  export function emptyDoc(id: string, name: string, avatar: string, created: number): ChildDoc;
  export function applyOps(doc: ChildDoc, ops: Op[]): void;  // set: creates intermediate maps; inc: missing → 0 + by
  ```
- Produces (`Store`, added to the existing methods, whose signatures stay the same):
  ```ts
  removeChild(id: string, now?: number): void;          // sets deleted = now (tombstone), hidden everywhere
  wallet(childId: string): Notes;                        // clamped
  earn(childId: string, notes: Notes): void;             // inc per denom
  buy(childId: string, given: Notes, change: Notes, food: FoodId): void;  // ONE commit: −given, +change, basket[food] +1
  basket(childId: string): Record<FoodId, number>;      // every FoodId present, clamped ≥ 0
  mealsOn(childId: string, day: string): number;
  pets(childId: string): Pet[];                          // sorted by born
  addPet(childId: string, species: Species, name: string, now: number): Pet;  // hatched false, growth 0
  markHatchPending(childId: string, petId: string): void;
  hatch(childId: string, petId: string): void;           // hatched true, hatchPending false
  feed(childId: string, petId: string, food: FoodId, day: string): void;
      // ONE commit: basket[food] −1, meals[day] +1, pets[petId].growth + growthPoints(price)
  subscribe(fn: () => void): () => void;                 // fired only by remote changes (Task 9); returns unsubscribe
  docs(): ChildDoc[];                                    // deep copies, deleted included (for sync)
  ```
  - Internals: one `commit(childId, ops)` applies the ops, saves, and (from Task 9) forwards them to a remote. Every mutation goes through it.
  - Storage key: `be-hoc:v2` = `{ children: Record<id, ChildDoc>, settings: { sound?: boolean } }`.
  - Migration: if `be-hoc:v2` is missing and `be-hoc:v1` is readable, build v2 from v1. Children keep their ids; `created` = index in the v1 array; progress and records are copied. Leave v1 untouched.
  - `listChildren` excludes deleted children and sorts by `created`. Every read on an unknown or deleted child returns empty or default values, never throws.

- [ ] **Step 1: Write the failing tests.**
  - In `tests/ops.test.ts`:
    - `set creates the path`: setting `["progress","L","3+4"]` to `{streak:1, missed:false}` creates the nested maps.
    - `inc adds to a missing counter`: incrementing `["wallet","1000"]` by 2, then by −1, gives 1.
  - In `tests/store.test.ts`:
    - Update the existing tests from key `be-hoc:v1` to `be-hoc:v2`. The removeChild test now asserts that the child is hidden from `listChildren` and that the saved JSON has `deleted` set.
    - Corrupt-data tests: also cover a corrupt `be-hoc:v2`.
    - Add:
      - `migrates v1 data`: v1 JSON holding child Bin with progress 1+1 streak 3 and record 50 000 is still readable through the v2 store, and v1 is untouched.
      - `earn and wallet`: earning `fewestNotes(8000)` twice gives `total(wallet) === 16000`.
      - `buy spends notes, takes change and adds food`: wallet `{10000:1}`, then `buy(id, {10000:1}, {2000:1, 1000:1}, "ca")`, gives wallet `{2000:1, 1000:1}` and `basket.ca === 1`.
      - `feed eats from the basket, counts the meal and grows the pet`: after buying "ca" and adding a hatched pet, `feed(id, pet, "ca", "2026-12-02")` gives `basket.ca === 0`, `mealsOn(id, "2026-12-02") === 1`, and growth 3.
      - `pets are kept in birth order and hatch`: `addPet` twice; then markHatchPending followed by hatch gives hatched true and hatchPending false.
      - `reads of an unknown child are empty`: `wallet("nope")` equals `NO_NOTES`, `pets("nope")` is `[]`, `mealsOn("nope", d)` is 0.
- [ ] **Step 2: Run them and watch them fail.** `npx vitest run tests/ops.test.ts tests/store.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement `src/sync/ops.ts`, then rewrite `src/store.ts` on top of it.** Keep `createStore(storage)` and `defaultStore()`. Ids stay time-based base36 plus random. `Pet.id` = `"p" + base36`.
- [ ] **Step 4: Run the whole suite.** `npm test`. Expected: all PASS. Other screens use only the unchanged store methods.
- [ ] **Step 5: Commit:** `feat: store v2 with ops, wallet, basket, meals and pets`.

### Task 4: New spoken sentences

**Files:**
- Modify: `src/voice/phrases.ts`, `tests/phrases.test.ts`
- Generate: `src/voice/phrases.json` (`node scripts/voice-list.mjs`). Recording is Task 11.

**Interfaces:**
- Consumes: `FOODS`, `PET_NAMES` (Task 2).
- Produces (exact Vietnamese copy, `k` in thousands, `n` is a pet name):
  ```ts
  export const priceSay = (foodName: string, k: number) => `${cap(foodName)} giá ${NUM_WORDS[k]} nghìn. Bé đưa tiền cho cô nhé!`;
  export const shortSay = (k: number) => `Còn thiếu ${NUM_WORDS[k]} nghìn nữa bé ơi.`;      // k 1..9
  export const changeSay = (k: number) => `Cô thối lại bé ${NUM_WORDS[k]} nghìn.`;          // k 1..9
  export const earnSay = (k: number) => `Bé được ${NUM_WORDS[k]} nghìn đồng!`;              // k 1..10
  export const hungrySay = (n: string) => `${n} đói rồi, bé cho ${n} ăn nhé!`;
  export const fullSay = (n: string) => `${n} no rồi, mai bé quay lại nhé!`;
  export const sleepySay = (n: string) => `${n} buồn ngủ rồi, mai ${n} ăn tiếp nhé.`;
  export const growSay = (n: string) => `${n} lớn lên rồi!`;
  export const hatchSay = (n: string) => `Trứng nở rồi! Chào ${n}!`;
  export const eggWaitSay = (n: string) => `Bé chơi xong một lượt là ${n} nở đó!`;
  export const PICK_EGG = "Bé chọn một quả trứng nhé.";
  export const PICK_NAME = "Bé đặt tên cho bạn ấy nhé.";
  export const NEW_EGG = "Bé được thêm một quả trứng mới!";
  export const YUM = "Ngon quá!";
  export const SHOP_HELLO = "Bé muốn mua gì nào?";
  export const NOT_ENOUGH = "Bé chưa đủ tiền, chơi thêm để kiếm tiền nhé.";
  export const ENOUGH = "Đủ tiền rồi, bé bấm Trả tiền nhé.";
  export const THANKS = "Cảm ơn bé!";
  export const BASKET_EMPTY = "Giỏ hết đồ ăn rồi, bé đi chợ nhé.";
  export const EARN_NONE = "Lần sau bé cố lên nhé!";
  export const MISS_YOU = "Nhớ bé quá!";
  ```
  - `allPhrases()` adds:
    - priceSay for all 8 foods,
    - shortSay and changeSay for 1..9,
    - earnSay for 1..10,
    - the 6 named sentences for every name in PET_NAMES,
    - every constant above.
  - Update the comment "Spoken sentences never contain free text" to say names come only from `PET_NAMES`.

- [ ] **Step 1: Write the failing tests** in `tests/phrases.test.ts`:
  - `money sentences`: `priceSay("cá", 7) === "Cá giá bảy nghìn. Bé đưa tiền cho cô nhé!"`; `changeSay(3) === "Cô thối lại bé ba nghìn."`; `earnSay(10) === "Bé được mười nghìn đồng!"`.
  - `every pet name has its sentences`: for each `n` of PET_NAMES, `allPhrases()` contains `hungrySay(n)` and `hatchSay(n)`.
  - `all phrases are unique and clip ids do not collide`: extend the existing check. New total = old 110 + the new ones; assert the exact count the implementation produces.
- [ ] **Step 2: Run it and watch it fail.** Expected: FAIL.
- [ ] **Step 3: Implement**, then run `node scripts/voice-list.mjs` to regenerate `phrases.json`.
- [ ] **Step 4: Run it.** `npx vitest run tests/phrases.test.ts tests/speech.test.ts`. Expected: PASS.
- [ ] **Step 5: Commit:** `feat: sentences for money, shop and pets`.

### Task 5: Drawings (pets, eggs, banknotes)

**Files:**
- Create: `src/pet/draw.ts`, `src/money/draw.ts`
- Modify: `src/styles.css`
- Test: `tests/draw.test.ts`

**Interfaces:**
- Consumes: `Species`, `Stage` (Task 2); `Denom`, `formatMoney` (Task 1).
- Produces:
  ```ts
  export type Mood = "idle" | "hungry" | "eating" | "happy" | "sleep";
  export function petSvg(species: Species, stage: Exclude<Stage, "egg">, mood: Mood): SVGSVGElement;
  //   root has class "pet-svg", data-species, data-stage, data-mood. Parts that animate carry classes
  //   "eyes" (blink), "mouth" (chew), "zzz" (sleep). CSS keyframes do the moving.
  export function eggSvg(species: Species): SVGSVGElement;  // class "egg-svg"; a different shell colour and spots per species
  export function noteEl(denom: Denom): HTMLElement;
  //   <span class="note" data-denom="5000"> with an inline SVG note: colour per §5.7, the big value "5.000" and the word "đồng"
  ```
- Style: follow the mockup the user chose (§5.3): round body, big eyes, blush; ears and a tail per species; a bow on adults.
  - Cat: pointed ears.
  - Dog: floppy ears.
  - Dinosaur: back spikes, green.
  - The three stages grow visibly bigger and gain features.
  - Exact shapes and colours are the builder's call (§6).

- [ ] **Step 1: Write the failing tests** in `tests/draw.test.ts` (jsdom):
  - `every species and stage draws`: for every species × baby/young/adult × mood, `petSvg` returns an `svg` with matching `dataset` values and a child with class `eyes`.
  - `eggs differ per species`: the three `eggSvg` outputs have different `outerHTML`.
  - `banknotes show their value`: `noteEl(5000).dataset.denom === "5000"` and its `textContent` includes `"5.000"`.
- [ ] **Step 2: Run it and watch it fail.** Expected: FAIL.
- [ ] **Step 3: Implement** the drawings, plus CSS keyframes in `styles.css`:
  - `.pet-svg` bounce;
  - `.eyes` blink;
  - `[data-mood=eating] .mouth` chew;
  - `[data-mood=sleep]` eyes closed and `.zzz` floating;
  - `[data-mood=happy]` jump;
  - `.egg-svg.shake` wobble;
  - `.note` sizing, about 72×34 px.
- [ ] **Step 4: Run it.** Expected: PASS. Then put a temporary gallery of all pets, eggs and notes on the dev server (port 5180, already running) and eyeball it in the browser pane. Delete the gallery before committing.
- [ ] **Step 5: Commit:** `feat: pet, egg and banknote drawings`.

### Task 6: Routes and the pet home screen

**Files:**
- Modify: `src/router.ts`, `src/ui.ts`, `src/main.ts`, `src/screens/children.ts`, `src/screens/menu.ts`, `src/styles.css`, `tests/dom-helpers.ts`, `tests/router.test.ts`, `tests/screens-menu.test.ts`
- Create: `src/screens/home.ts`
- Test: `tests/home.test.ts`

**Interfaces:**
- Consumes: the Store methods from Task 3; `petSvg`, `eggSvg`, `noteEl` (Task 5); phrases (Task 4); `makeDraggable` (existing); `activePet`, `stageOf`, `mealsToNext`, `freeSpecies`, `freeNames` (Task 2).
- Produces:
  - `Route` gains:
    - `{ name: "home"; childId }` ↔ `#/nha/<id>`,
    - `{ name: "shop"; childId }` ↔ `#/cho/<id>`,
    - `{ name: "parent" }` ↔ `#/bo-me`,
    - `{ name: "join"; code: string }` ↔ `#/gia-dinh/<code>`.
  - `resolveRoute`: home and shop fall back to `children` when the child does not exist; parent and join always resolve.
  - `Deps.today(): string`. `main.ts` uses `dayKey(new Date())`; `testDeps` uses a settable fake that defaults to `"2026-12-02"` and is returned as `setDay`.
  - `rightSide(deps, childId?, ...extra)` shows a wallet chip `.wallet-chip` ("👛 8.000đ") before the sound toggle when `childId` is given.
  - `renderHome(root: HTMLElement, deps: Deps, r: { name: "home"; childId: string }): Cleanup`.
  - The children screen's kid button navigates to `home`. The grades menu "back" goes to `home`.
- **Home behaviour** (§5.1, §5.3, §5.4), driven by `pets(childId)`:
  1. **No active pet and `freeSpecies` not empty:** egg picker `.egg-pick` (one button per free species, showing `eggSvg`). Say `PICK_EGG` on the first pet, `NEW_EGG` otherwise. A click shows the name picker `.name-pick`, one button per `freeNames`, and says `PICK_NAME`. Clicking a name calls `addPet` and re-renders.
  2. **Active pet is an egg:**
     - Without hatchPending: egg in the yard, says `eggWaitSay(name)`.
     - With hatchPending: egg gets class `shake`; after `await deps.wait(1500)` call `hatch`, re-render with the baby, and say `hatchSay(name)`.
  3. **Active pet is hatched** (or, when every pet is adult, the "feeding target"): pet in the centre of the yard `.yard .pet.main`. Adults stand at the side `.pet.side`. When every pet is adult, clicking a side pet makes it the feeding target (screen state only).
     - Mood is `sleep` if `mealsOn(today) ≥ MEALS_PER_DAY`, otherwise `hungry`.
     - Meal dots `.meals` show `MEALS_PER_DAY` slots.
     - Growth bar `.grow` reads `Còn N bữa nữa là thành <species title> lớn`. Use "nhỡ" for baby→young; hide the bar for adults.
     - Food tray `.food-tray`: one `.food` button per food with count > 0, with icon and `×count`.
     - **Feeding:** drag a food onto `.pet.main` (makeDraggable) **or** click it. If the pet is asleep, say `sleepySay` and nothing changes. Otherwise:
       - `store.feed(childId, pet.id, food, deps.today())`, with today read at feed time;
       - set mood `eating`;
       - say `YUM`;
       - `await deps.wait(1200)`, then re-render;
       - say `growSay` if the stage went up, with confetti class `.celebrate` on the yard;
       - if this meal filled the day, say `fullSay`.
       - While eating, further feeds are ignored (`busy` flag).
     - Greeting when the pet is awake: `hungrySay(name)`. If the child gave no meal yesterday or today (`mealsOn(yesterday) === 0 && mealsOn(today) === 0`) and the pet has eaten before (growth > 0), say `MISS_YOU` first (§5.3: "Nhớ bé quá!", never a reproach). With an empty basket, `BASKET_EMPTY` follows.
  4. Two big buttons, always shown: `🎮 Chơi kiếm tiền` → `{name:"grades"}`, and `🏪 Đi chợ` → `{name:"shop"}`. Header title is the pet's name, or "Nhà của bé" before there is a pet. Back → children.

- [ ] **Step 1: Write the failing tests.**
  - `tests/router.test.ts`: round-trip hashes for home, shop, parent and join; an unknown child's home resolves to children.
  - `tests/home.test.ts` (use `testDeps`, store from deps, `flush`):
    - `a new child picks an egg, then a name`: 3 `.egg-pick`; click the first, then 8 `.name-pick`; click "Bông", then `store.pets(id)` has one pet named Bông with species `meo` that is not hatched.
    - `an egg waits until a round is finished`: no `.pet-svg`, `.egg-svg` shown.
    - `a pending egg hatches on the home screen`: after markHatchPending, render, flush, then the pet is hatched and `.pet.main [data-stage=baby]` exists.
    - `clicking food feeds the pet and counts a meal`: buy "tao" (via `store.buy`), hatched pet; click `.food`, flush, then `mealsOn === 1` and growth 1.
    - `a meal cannot be given twice while the pet is eating`: two rapid clicks on two foods give `mealsOn === 1`.
    - `after three meals the pet sleeps and refuses food`: three meals, then mood `sleep`; a fourth click leaves the basket count unchanged.
    - `meal count uses the day of each feed`: two meals on "2026-12-02", then `setDay("2026-12-03")` without re-rendering, then click a food; `mealsOn("2026-12-03") === 1` and the pet is not asleep.
    - `a pet that missed the child says so kindly`: growth 5, no meals on "2026-12-01" or "2026-12-02", then spoken sentences start with `MISS_YOU`.
    - `reaching a new stage celebrates`: pet at growth 14, feed a 1-point food, then `.celebrate` is present and `[data-stage=young]`.
    - `an adult pet brings a new egg`: one adult pet gives 2 `.egg-pick` (the other species).
    - `play and shop buttons go to the menu and the shop`: navigate routes recorded.
    - `drag food onto the pet feeds it`: stub `getBoundingClientRect` like `drag.test.ts` and dispatch pointerdown/move/up.
  - Update `screens-menu.test.ts`: grades back → home.
- [ ] **Step 2: Run them and watch them fail.** Expected: FAIL.
- [ ] **Step 3: Implement** the routes, `Deps.today`, the wallet chip, `renderHome`, the main.ts dispatch for home (the shop, parent and join cases render a placeholder until their tasks), and CSS (yard with sky and grass like the mockup).
- [ ] **Step 4: Run** `npm test`. Expected: all PASS.
- [ ] **Step 5: Commit:** `feat: pet home with eggs, hatching, feeding and daily meals`.

### Task 7: Earnings and hatching from the play screen

**Files:**
- Modify: `src/screens/play.ts`, `src/styles.css`, `tests/play.test.ts`

**Interfaces:**
- Consumes: `earnings`, `fewestNotes`, `notesList`, `formatMoney` (Task 1); `noteEl` (Task 5); `earnSay`, `EARN_NONE` (Task 4); `store.earn`, `store.pets`, `markHatchPending` (Task 3); `activePet`, `stageOf` (Task 2).
- Behaviour in `finish()`, which runs only when the round completes. Leaving mid-round never reaches it.
  - `const k = round.firstTryCorrect()` (already excludes repeats); `store.earn(childId, fewestNotes(earnings(k)))`.
  - If `activePet(pets)` is an unhatched egg, call `markHatchPending`.
  - Result adds `.result-money` with `+` and `formatMoney`, plus one `noteEl` per note, which fly into the top-bar wallet chip with a CSS animation.
  - Speech: `[ROUND_DONE, (NEW_RECORD), k > 0 ? earnSay(k) : EARN_NONE]`.
  - Buttons: primary `Về nhà <pet name>` (just `Về nhà` with no pet) → home; `Chơi lại` stays. Remove `Về bài`; the header back still goes to the lesson.
  - The wallet chip in the header is repainted after earning.

- [ ] **Step 1: Write the failing tests** in `tests/play.test.ts`:
  - Update the test that clicked "Về bài" to click `Về nhà` and expect `{name:"home"}`.
  - `a finished round pays 1.000đ per first-try answer`: answer all 10 correctly, then `total(store.wallet(id)) === 10000`, and `.result-money` text includes `10.000đ`.
  - `leaving mid-round earns nothing`: answer 3, call cleanup, then the wallet total is 0.
  - `playing again pays each finished round once`: finish, "Chơi lại", finish again, then 20 000 total.
  - `finishing a round readies the egg`: with an unhatched pet, finish, then `pets[0].hatchPending === true`.
- [ ] **Step 2: Run it and watch it fail.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npm test`. Expected: PASS.
- [ ] **Step 5: Commit:** `feat: rounds pay Vietnamese money and hatch the egg`.

### Task 8: Tiệm cô Lan (shop)

**Files:**
- Create: `src/screens/shop.ts`
- Modify: `src/main.ts` (route), `src/styles.css`
- Test: `tests/shop.test.ts`

**Interfaces:**
- Consumes: `FOODS` (Task 2); `pay`, `canAdd`, `total`, `notesList`, `subNotes`, `addNotes`, `NO_NOTES` (Task 1); `noteEl` (Task 5); `store.wallet`, `store.buy` (Task 3); `priceSay`, `shortSay`, `changeSay`, `SHOP_HELLO`, `NOT_ENOUGH`, `ENOUGH`, `THANKS` (Task 4); `makeDraggable`.
- Produces: `renderShop(root: HTMLElement, deps: Deps, r: { name: "shop"; childId: string }): Cleanup`.
- **Behaviour** (§5.5, mockup):
  - Header "Tiệm cô Lan", back → home. Says `SHOP_HELLO`.
  - Grid of 8 `.food-item` buttons with icon and price. Items with `price > total(wallet)` get `.locked` and 🔒; a click says `NOT_ENOUGH`.
  - Clicking an affordable item selects it (`.sel`), opens the counter `.counter` with the cashier 👩‍🍳 and a speech bubble, says `priceSay(name, price/1000)`, and clears the tray (notes return to the wallet).
  - The wallet row `.shop-wallet` shows one `noteEl` per note (`notesList(wallet − tray)`).
    - Clicking a wallet note **or** dragging it onto `.tray` moves it to the tray if `canAdd(price, tray)`; otherwise say `ENOUGH`.
    - Clicking a tray note moves it back.
  - `.tray-sum` shows the notes in thousands joined by " + ", then " = N nghìn". Empty tray: "Kéo tiền vào đây".
  - `Trả tiền` button `.pay`, disabled while the tray is empty:
    - `short`: say `shortSay(missing/1000)`; the tray stays.
    - `ok`: `store.buy(childId, tray, change, food)`; say `[changeSay(total(change)/1000) if any change, THANKS]`; the food icon flies to a `.bought` badge; reset the selection; repaint the wallet and locks.
    - A `busy` flag blocks further pays until the speech/animation `await` resolves.

- [ ] **Step 1: Write the failing tests** in `tests/shop.test.ts`:
  - `items too dear are locked`: wallet 5 000 gives `.locked` on 6 000, 7 000 and 9 000 only.
  - `exact payment buys the food`: wallet `fewestNotes(8000)`; click "cá" (7 000); click the 5 000 and 2 000 notes; `.tray-sum` reads "5 + 2 = 7 nghìn"; click Trả tiền, flush; then basket `ca === 1` and wallet total 1 000.
  - `short payment asks for more`: tray 5 000 for cá, then pay; nothing bought and the tray still has 5 000.
  - `paying more gives change`: wallet `{10000:1}`, cá, tray 10 000, pay; wallet `{2000:1, 1000:1}` and spoken sentences include `changeSay(3)`. Use a recording speech fake like `count-pick.test.ts`.
  - `the tray refuses notes once the price is covered`: cá with 5 000 + 2 000 on the tray; clicking a 1 000 note leaves it in the wallet.
  - `double click on pay buys once`: two synchronous clicks give `basket.ca === 1`.
  - `a note can be dragged onto the tray`: stub rects, pointer events.
- [ ] **Step 2: Run it and watch it fail.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npm test`. Expected: PASS.
- [ ] **Step 5: Commit:** `feat: shop where the child counts banknotes and gets change`.

### Task 9: Sync core (remote interface, family merge, multi-device fake)

**Files:**
- Create: `src/sync/remote.ts`, `src/sync/family.ts`, `tests/mem-remote.ts`
- Modify: `src/store.ts`
- Test: `tests/sync.test.ts`

**Interfaces:**
- Consumes: `ChildDoc`, `Op`, `applyOps`, `emptyDoc` (Task 3); `Store`.
- Produces (`remote.ts`):
  ```ts
  export interface Remote {
    /** True when families/<code> exists on the server; rejects when offline. */
    exists(): Promise<boolean>;
    /** Creates families/<code> ({ created }). */
    create(): Promise<void>;
    /** Every child doc of the family, read from the server. Rejects when offline. */
    fetchChildren(): Promise<ChildDoc[]>;
    /** Sends ops for one child. Fire-and-forget: queued while offline. Counters use server-side increment. */
    apply(childId: string, ops: Op[]): void;
    /** Calls back with the whole child list on every change, including this device's own writes. */
    subscribe(cb: (docs: ChildDoc[]) => void): () => void;
  }
  export type RemoteFactory = (code: string) => Promise<Remote>;
  ```
- Produces (`store.ts` additions):
  ```ts
  attach(remote: Remote): void;   // later commits are also sent with remote.apply; each subscribe callback
                                  // replaces the mirror's children with the remote docs, saves, then calls subscribers
  replaceAll(docs: ChildDoc[]): void;  // used by join before attach
  ```
- Produces (`family.ts`):
  ```ts
  export const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";  // no 0/O/1/I
  export function makeCode(rng: () => number): string;    // 12 chars
  export function formatCode(code: string): string;       // "ABCD-EFGH-JKLM"
  export function parseCode(input: string): string | null; // strips spaces and dashes, uppercases, validates length and alphabet
  export const FAMILY_KEY = "be-hoc:family";
  export function savedFamily(storage: Storage | null): string | null;
  export function saveFamily(storage: Storage | null, code: string | null): void;
  export const normName: (s: string) => string;           // trim, collapse spaces, lowercase
  export function docToOps(doc: ChildDoc): Op[];         // set for plain fields and progress/records/pet fields; inc for wallet/basket/meals/growth
  export type MergePlan = { uploads: { childId: string; ops: Op[] }[]; merged: { name: string; into: string }[] };
  export function mergePlan(local: ChildDoc[], family: ChildDoc[]): MergePlan;
  //   local child (not deleted) whose normName matches a non-deleted family child → merge into that family id:
  //     progress per fact: higher streak wins, missed = either missed  → set
  //     records per game: shorter time  → set (only if better or missing)
  //     wallet/basket/meals → inc by the local counts
  //     pets: only if the family child has no pets → set the local pets (growth via inc)
  //   otherwise → docToOps(local) under its own id. Deleted local children are skipped.
  export function createFamily(store: Store, storage: Storage | null, factory: RemoteFactory, rng: () => number): Promise<string>;
  //   code = makeCode; remote = factory(code); await remote.create(); upload docToOps of every local child; saveFamily; store.attach(remote)
  export type JoinResult = { ok: true; merged: string[] } | { ok: false; reason: "not-found" | "offline" };
  export function joinFamily(store: Store, storage: Storage | null, factory: RemoteFactory, code: string): Promise<JoinResult>;
  //   remote = factory(code); exists() false → not-found; any rejection → offline;
  //   family = fetchChildren(); plan = mergePlan(store.docs(), family); apply uploads;
  //   store.replaceAll(family with the plan applied locally); saveFamily; store.attach(remote); merged = plan.merged names
  ```
- Fake (`tests/mem-remote.ts`): `createMemBackend()` returns `{ factory(deviceId): RemoteFactory, setOnline(deviceId, on), docs(code) }`.
  - Shared state: `families: Map<code, Map<childId, ChildDoc>>`.
  - `apply` queues per device while offline and flushes in order when back online. Increments are applied on the backend at flush time, like Firestore.
  - `subscribe` notifies all online devices of that code, using a microtask.
  - A device's own writes are reflected to itself at once (latency compensation), so the store stays in sync.

- [ ] **Step 1: Write the failing tests** in `tests/sync.test.ts` (two stores A and B with separate MemStorage, one backend):
  - `codes are readable and parse back`: `makeCode` gives 12 chars from the alphabet; `parseCode(formatCode(c).toLowerCase())` equals `c`; `parseCode("abc")` is null.
  - `creating a family uploads this device's children`: A has Bin, then createFamily; the backend has Bin; `savedFamily` is set.
  - `joining merges a child with the same name`: A family with Bin (streak 3 on 1+1, record 60 000, wallet 5 000). B local has "bin " (streak 1 on 1+1, missed on 2+2, record 50 000, wallet 2 000). B joins, flush. Then:
    - B lists one Bin with A's id;
    - progress 1+1 streak 3, 2+2 missed;
    - record 50 000;
    - wallet total 7 000 on both devices;
    - `merged` is `["Bin"]`.
  - `joining with an unknown code says not-found`; `joining offline says offline`.
  - `a change on one device reaches the other`: after joining, A earns 3 000; flush; B's wallet total includes it and B's `subscribe` listener was called.
  - `offline earnings from two devices add up`: B goes offline; A earns 2 000 and B earns 5 000; B back online; flush; both show +7 000.
  - `late increments do not bring a deleted child back`: B goes offline; B earns for Bin; A `removeChild(Bin)`; B online; flush; neither device lists Bin.
  - `without a family nothing is sent`: a store with no remote works exactly as before (existing suite).
- [ ] **Step 2: Run it and watch it fail.** Expected: FAIL.
- [ ] **Step 3: Implement** `remote.ts`, `family.ts`, the store additions and `tests/mem-remote.ts`.
- [ ] **Step 4: Run** `npm test`. Expected: all PASS.
- [ ] **Step 5: Commit:** `feat: family sync core with conflict-free counters and name merge`.

### Task 10: Parent area, join link, Firestore adapter, live updates

**Files:**
- Create: `src/screens/parent.ts`, `src/screens/join.ts`, `src/sync/firebase-config.ts`, `src/sync/firestore-remote.ts`, `firestore.rules`, `docs/firebase-setup.md`
- Modify: `src/screens/children.ts`, `src/screens/edit-person.ts`, `src/main.ts`, `src/styles.css`, `package.json` (`npm install firebase@^13.4.0 qrcode-generator@^2.0.4`)
- Test: `tests/parent.test.ts`

**Interfaces:**
- Consumes: everything from Task 9; `Route` parent/join (Task 6).
- Produces:
  - `Deps.family: { factory: RemoteFactory | null; storage: Storage | null }`. `factory` is null when `FIREBASE_CONFIG` is null. `testDeps` defaults to `{ factory: null, storage: new MemStorage() }`, and tests pass a MemBackend factory.
  - `renderParent(root, deps): Cleanup` and `renderJoin(root, deps, r: { name: "join"; code: string }): Cleanup`.
  - `export const FIREBASE_CONFIG: import("firebase/app").FirebaseOptions | null = null;` Use a type-only import, which does not count as importing firebase.
  - `export function firestoreRemote(config): RemoteFactory`:
    - lazy `await import("firebase/app" | "firebase/auth" | "firebase/firestore")`;
    - `initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) })`;
    - `signInAnonymously` once.
    - Paths: `families/{code}` and `families/{code}/children/{childId}`.
    - `apply` uses `setDoc(ref, nested, { merge: true })`. Build `nested` from the op paths, using `increment(by)` for inc ops. Build it as nested objects, never dotted strings, because keys like `3+4` and `2026-12-02` must not be parsed as field paths.
    - `subscribe` uses `onSnapshot(collection(...))`.
    - `exists` and `fetchChildren` use `getDocFromServer` and `getDocsFromServer`.
- **Children screen:** the ⚙️ button `.parent-gate` (top bar, small) opens `{name:"parent"}` only after a **2 s hold** (pointerdown starts a 2000 ms timer; pointerup, pointerleave or pointercancel cancels it). A plain click does nothing, and the button gets a visible fill animation while held.
- **Edit sheet:** remove the `Xoá` button (§5.6).
- **Parent screen** ("Bố mẹ", back → children):
  - **Children list:** each child has `Xoá` → `window.confirm("Xoá <name> trên tất cả các máy? Thú, tiền và tiến độ của <name> sẽ mất.")` → `store.removeChild(id)`.
  - **Family section:**
    - factory null: show "Chưa cài đồng bộ. Xem docs/firebase-setup.md.".
    - Not in a family: `Tạo gia đình` button, plus a code input `.family-code` with a `Vào gia đình` button. Shows errors "Không tìm thấy gia đình" or "Cần có mạng để vào gia đình".
    - In a family: the formatted code, a QR SVG (`qrcode-generator`, type 0, level "M") of `location.origin + location.pathname + "#/gia-dinh/" + code`, and the line "Máy khác: quét mã QR hoặc nhập mã này".
    - After a join that merged children: "Đã gộp: Bin, Na".
- **Join screen:** `parseCode(r.code)`.
  - Invalid code or no factory: a message plus a button back to children.
  - Already in this family: navigate to children.
  - Otherwise: "Vào gia đình ABCD-EFGH-JKLM?" with a `Vào` button → `joinFamily` → show the result → button to children.
- **main.ts:**
  - Build `deps.family`.
  - On boot, when there is a factory and a saved family, `factory(code).then((r) => store.attach(r))`.
  - `store.subscribe(() => quietRender())`. `quietRender` re-renders the current route **unless** it is `play`, or an element `.dragging` exists (then retry after 1000 ms). It mutes speech during the re-render: `speech.setEnabled(false)`, render, then `speech.setEnabled(store.soundOn())`.
- **`firestore.rules`** (exact):
  ```
  rules_version = '2';
  service cloud.firestore {
    match /databases/{db}/documents {
      match /families/{code} {
        allow get, create, update: if request.auth != null;
        allow list, delete: if false;
        match /children/{childId} {
          allow read, write: if request.auth != null;
        }
      }
    }
  }
  ```
- **`docs/firebase-setup.md`:** Vietnamese, the six console steps of spec §7, each with where to click. It ends with "gửi đoạn cấu hình `firebaseConfig` cho Claude".

- [ ] **Step 1: Write the failing tests** in `tests/parent.test.ts` (fake timers where needed):
  - `the gear opens the parent area only after a 2-second hold`: pointerdown, advance 1 900 ms, pointerup → no navigation. pointerdown, advance 2 000 ms → `{name:"parent"}`.
  - `the edit sheet has no delete button any more`.
  - `deleting a child asks first and hides them`: stub `window.confirm` to return true; the asked text contains "trên tất cả các máy"; `listChildren` no longer has the child.
  - `without Firebase the family section explains how to set it up`.
  - `create family shows the code and a QR`: MemBackend factory, then click; `.family-code-shown` matches `/^[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/` and an `svg` QR exists.
  - `join by typing a code merges and reports names`: device B joins A's code; "Đã gộp: Bin" appears.
  - `a join link asks before joining`: `renderJoin` with a valid code shows the `Vào` button and does not join until it is clicked.
- [ ] **Step 2: Run it and watch it fail.** Expected: FAIL.
- [ ] **Step 3: Implement.** Install the two packages and commit the lockfile. `firestore-remote.ts` has no unit test; it is covered by the type check and the manual check in Task 11.
- [ ] **Step 4: Run** `npm test && npm run build`. Expected: tests PASS. In the build output, firebase must be in its own lazily loaded chunk, not in the main `index-*.js`; check with `ls dist/assets` and grep the main chunk for `firestore`, which should find nothing.
- [ ] **Step 5: Commit:** `feat: parent area, family codes with QR, Firestore adapter and live updates`.

### Task 11: Voice clips, full check, deploy

**Files:**
- Generate: `public/voice/*.mp3` (new clips)
- Modify: `README.md` (pets, shop, family sync, link to `docs/firebase-setup.md`)

- [ ] **Step 1: Record the new clips** in the background: `npm run voice` (the recorder skips existing clips). Expected: it ends with all sentences recorded. Verify every id in `phrases.json` has an mp3 larger than 2 KB.
- [ ] **Step 2: Full suite and build.** `npm test && npm run build`. Expected: all PASS, build OK.
- [ ] **Step 3: Browser check** on the dev server (port 5180), at 1024×768 and with the mobile preset:
  - new child → egg → name → play one round → home: hatching → shop: buy with change → feed 3 times → sleep;
  - parent area via a 2 s hold;
  - no page scroll; no console errors.
- [ ] **Step 4: Commit** the clips and README: `feat: voice clips for pets and shop` / `docs: readme for round 2`.
- [ ] **Step 5: Final whole-branch review** (fresh reviewer), with the fix pass as the executing skill describes. Then `git push`; GitHub Actions deploys. Verify https://ptung90.github.io/be-hoc/ loads home and shop, and new clips return 200.
- [ ] **Step 6: Hand the Firebase steps to the user** (`docs/firebase-setup.md`). When the config arrives:
  - put it in `firebase-config.ts`, commit and push;
  - check manually with two browsers on the same code, one going offline: earnings on both devices add up after reconnecting.
