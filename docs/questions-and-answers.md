# Questions & answers in Follow the Path

This document describes **how clues and multiple-choice answers are modeled**, how they surface in the UI and API, and **every seeded question and answer option** in the repo as of `apps/api/db/seed.sql`.

---

## Concepts (database)

| Table | Role |
|--------|------|
| **`clues`** | One **question** per row: `question`, optional `scripture_ref`, `clue_type`, `is_finale`, optional `time_limit_sec`. |
| **`answer_options`** | Up to four **choices** per clue: `option_text`, `is_correct` (exactly one correct per clue in seed data), `sort_order` (display order). |
| **`mission_stops`** | Orders the path: each stop ties a **location** (map pin) to one **clue** by `step_order` (0-based in the app: “Stop 1” = `current_step` 0). |
| **`missions`** | Wrapper with title/intro/difficulty; belongs to a **`game_modes`** row. |

Clues don’t belong to missions directly—they’re **reused by linking through `mission_stops`**.

Clue metadata (from schema):

- **`clue_type`**: `scripture` \| `geography` \| `parable` \| `history`
- **`is_finale`**: when true, UI shows a **Finale** badge; if **`time_limit_sec`** is set, the mission page starts a countdown (see **Acts 13:1** below).
- **`time_limit_sec`**: informational for the finale timer in the UI; scoring does not currently decay by remaining time beyond `gameService` awarding fixed points.

---

## Session flow (API & scoring)

Source: `apps/api/src/gameService.js`.

1. **`POST /api/sessions`** with `{ missionId }` creates **`game_sessions`**, `current_step = 0`, `score = 0`, `status = active`.
2. **`GET /api/sessions/:id`** loads the mission’s stops, then builds a **public view**:
   - Map shows **revealed** stops up through the current step (and all stops if the mission is complete).
   - **Only the current stop’s clue** is returned as `currentClue`, with **options** loaded from `answer_options`.
3. **`POST /api/sessions/:id/answer`** with `{ clueId, answerOptionId }` must match the **current** stop’s clue; otherwise `CLUE_MISMATCH`.
4. On a **correct** answer:
   - **+100** points, or **+150** if that stop’s clue is a finale (`is_finale`), i.e. **+50** bonus on top of 100.
   - If it was the **last** stop, `status` becomes **complete**; otherwise `current_step` increments.
5. On an **incorrect** answer, **no** step advance and **0** points (player can try another option).

---

## UI layout (where Q&A appears)

Source: `apps/web/src/pages/MissionPage.tsx`.

- **Left (wide)**: **map** with markers for revealed stops (`MissionMap`).
- **Right (`aside.clue-panel`)**:
  - Heading **“Seek the Word”** plus **Finale** badge when `isFinale`.
  - **Scripture reference** line when `scriptureRef` is set.
  - **Question** paragraph (`clue.question`).
  - **Four buttons** (`option-btn`), one per `clue.options` row (text = `option_text`).
  - After submit: **feedback** (correct / try again) and optional **timer** line for finale with `timeLimitSec`.

Options are shown in **`sort_order`** ascending (as returned by the API query).

---

## Missions in the seed data

### 1. The Lost Scroll: Jerusalem to Corinth

- **Mode**: Journey of Paul (`journey_of_paul`)
- **Mission slug**: `lost-scroll-jerusalem-corinth`
- **Difficulty**: medium
- **Stops (in play order)**:

| Step | Map location | Scripture / ref | Clue type | Finale / timer |
|------|----------------|-----------------|-----------|----------------|
| 1 | Damascus | Acts 9 | scripture | — |
| 2 | Antioch (Syria) | Acts 13 | scripture | — |
| 3 | Ephesus | Acts 19 | scripture | — |
| 4 | Corinth | Acts 18 | scripture | — |
| 5 | Antioch (Syria) | Acts 13:1 | history | Finale · **45 s** countdown in UI |

#### Stop 1 — Acts 9 (Damascus)

**Question**

> A sacred scroll was traced from Jerusalem toward a city where Saul encountered the risen Lord on the road. Which city?

**Answers**

| Option | Correct? |
|--------|----------|
| Damascus | ✅ |
| Tarsus | |
| Caesarea | |
| Athens | |

#### Stop 2 — Acts 13 (Antioch)

**Question**

> Paul set out from here with Barnabas on the Spirit-led mission recorded in Acts 13.

**Answers**

| Option | Correct? |
|--------|----------|
| Antioch (Syria) | ✅ |
| Jerusalem | |
| Damascus | |
| Rome | |

#### Stop 3 — Acts 19 (Ephesus)

**Question**

> Paul taught publicly for two years in this major city where the Ephesian uproar unfolded.

**Answers**

| Option | Correct? |
|--------|----------|
| Ephesus | ✅ |
| Corinth | |
| Philippi | |
| Thessalonica | |

#### Stop 4 — Acts 18 (Corinth)

**Question**

> Paul teamed with Aquila and Priscilla and wrote earnest letters from this prominent Greek congregation.

**Answers**

| Option | Correct? |
|--------|----------|
| Corinth | ✅ |
| Ephesus | |
| Antioch (Syria) | |
| Babylon | |

#### Stop 5 — Acts 13:1 (Antioch) — **Finale**

**Question**

> The Calling: name the missionary base where prophets and teachers were sent out before Paul sailed westward repeatedly.

**Answers**

| Option | Correct? |
|--------|----------|
| Antioch (Syria) | ✅ |
| Jerusalem | |
| Joppa | |
| Ephesus | |

---

### 2. Prophet Pursuit: The Fleeing Servant

- **Mode**: Prophet Pursuit (`prophet_pursuit`)
- **Mission slug**: `prophet-joppa-intro`
- **Difficulty**: easy
- **Stops**: single stop at **Joppa**.

#### Stop 1 — Jonah 1:3 (Joppa)

**Question**

> Jonah tried to flee toward Tarshish from this coastal port.

**Answers**

| Option | Correct? |
|--------|----------|
| Joppa | ✅ |
| Nineveh | |
| Tyre | |
| Caesarea | |

---

### 3. The Missing Messenger

- **Mode**: Parable Paths (`parable_paths`)
- **Mission slug**: `missing-messenger`
- **Difficulty**: medium
- **Stops (in play order)**:

| Step | Map location | Scripture / ref (DB) | Finale / timer |
|------|----------------|---------------------|----------------|
| 1 | Bethlehem | Luke 2 / Micah 5:2 | — |
| 2 | Jericho | Joshua 6 | — |
| 3 | Nazareth | Luke 2:51-52 | — |
| 4 | Mount Carmel | 1 Kings 18 | — |
| 5 | Jerusalem | Matthew 27-28 | Finale · **45 s** |

<details>
<summary>Expand all questions & answers</summary>

#### Stop 1 — Bethlehem  
**Question:** A messenger carrying an important scroll was last seen near the town where Christ was born. Which town is it?  
**Answers:** Bethlehem ✅ · Nazareth · Jericho · Samaria  

#### Stop 2 — Jericho  
**Question:** The trail leads to the city where massive walls fell after Israel marched around them. Which city?  
**Answers:** Jericho ✅ · Jerusalem · Babylon · Damascus  

#### Stop 3 — Nazareth  
**Question:** The messenger was spotted in the town where Christ grew up as a child.  
**Answers:** Nazareth ✅ · Bethlehem · Rome · Corinth  

#### Stop 4 — Mount Carmel  
**Question:** Fire once fell from heaven here when Elijah challenged the prophets of Baal.  
**Answers:** Mount Carmel ✅ · Mount Sinai · Jerusalem · Joppa  

#### Stop 5 — Finale — Jerusalem  
**Question:** Final Pursuit: the messenger returned to the city where Christ was crucified and rose again. Name the city.  
**Answers:** Jerusalem ✅ · Bethlehem · Antioch · Nineveh  

</details>

---

### 4. Jonah’s Escape Route

- **Mode**: Prophet Pursuit (`prophet_pursuit`)
- **Mission slug**: `jonahs-escape-route`
- **Difficulty**: easy  

| Step | Map location | Scripture / ref (DB) |
|------|----------------|---------------------|
| 1 | Joppa | Jonah 1:3 · ship (unique DB key; Jonah 1:3 is used separately on *Prophet Pursuit: The Fleeing Servant*) |
| 2 | Nineveh | Jonah 3 |
| 3 | Mediterranean Sea | Jonah 1:15 |

<details>
<summary>Expand all questions & answers</summary>

#### Stop 1 — Joppa  
**Question:** Jonah boarded a ship here while trying to flee from Almighty God’s command.  
**Answers:** Joppa ✅ · Nineveh · Egypt · Corinth  

#### Stop 2 — Nineveh  
**Question:** Almighty God sent Jonah to warn this great city to repent.  
**Answers:** Nineveh ✅ · Babylon · Jerusalem · Athens  

#### Stop 3 — Mediterranean Sea (“The Great Sea”)  
**Question:** During the storm, Jonah was thrown into this body of water.  
**Answers:** Mediterranean Sea ✅ · Red Sea · Jordan River · Dead Sea  

</details>

---

### 5. Kingdom Chase

- **Mode**: Kings & Kingdoms (`kings_kingdoms`)
- **Mission slug**: `kingdom-chase`
- **Difficulty**: medium  

| Step | Map location | Scripture / ref |
|------|----------------|-----------------|
| 1 | Bethlehem | 1 Samuel 16 |
| 2 | Jerusalem | 1 Kings 6 |
| 3 | Babylon | 2 Kings 25 |

<details>
<summary>Expand all questions & answers</summary>

#### Stop 1 — Bethlehem  
**Question:** A young shepherd who became king was born in this town.  
**Answers:** Bethlehem ✅ · Jericho · Rome · Damascus  

#### Stop 2 — Jerusalem  
**Question:** King Solomon built the temple in this holy city.  
**Answers:** Jerusalem ✅ · Babylon · Antioch · Samaria  

#### Stop 3 — Babylon  
**Question:** God’s people were taken captive into this kingdom after Jerusalem fell.  
**Answers:** Babylon ✅ · Egypt · Corinth · Ephesus  

</details>

---

### 6. Fast Lightning Round

- **Mode**: Kings & Kingdoms (`kings_kingdoms`)
- **Mission slug**: `lightning-fast-bonus`
- **Difficulty**: easy  
- **Map pins** (for answers that are places): Red Sea, Mount Ararat region, Valley of Elah, Damascus (Paul), Sea of Galilee (Peter walking on water).

| Step | Hint location | Scripture / ref (DB) |
|------|---------------|----------------------|
| 1 | Red Sea | Exodus 14 |
| 2 | Ararat region | Genesis 6-8 |
| 3 | Valley of Elah | 1 Samuel 17 |
| 4 | Damascus | Acts 13:9 *(chosen so it does not collide with **Acts 13** used by *Lost Scroll*)* |
| 5 | Sea of Galilee | Matthew 14 |

<details>
<summary>Expand all questions & answers</summary>

#### Q1 — Red Sea  
**Question:** Which sea did Moses part?  
**Answers:** Red Sea ✅ · Dead Sea · Sea of Galilee · Mediterranean Sea  

#### Q2 — Noah  
**Question:** Who built the ark before the flood?  
**Answers:** Noah ✅ · Moses · David · Peter  

#### Q3 — Goliath  
**Question:** Which giant did David defeat?  
**Answers:** Goliath ✅ · Pharaoh · Caesar · Herod  

#### Q4 — Paul’s earlier name  
**Question:** Paul was once known by what name?  
**Answers:** Saul ✅ · Simon · Titus · Abram  

#### Q5 — Walking on water  
**Question:** Which disciple walked on water toward Christ?  
**Answers:** Peter ✅ · John · Matthew · Thomas  

</details>

---

## Keeping `scripture_ref` unique in the seed script

Mission stops are wired with `JOIN clues ON c.scripture_ref = '…'`. If **two clues share the same `scripture_ref`**, that join can match multiple rows and break inserts. That is why Jonah’s **second** Joppa question uses **`Jonah 1:3 · ship`**, while the shorter intro mission keeps **`Jonah 1:3`**, and the lightning **Paul/Saul** question uses **`Acts 13:9`** instead of **`Acts 13`** (already used on *Lost Scroll*).

---

## Kid-first experience (design notes — not enforced in code)

To keep momentum and the “unlocking journey” feeling for children:

- Write clues like detective trails (“The trail leads to…”, “A witness reported…”), not textbook prompts.
- Reveal map stops gradually (already modeled by progressive `revealedStops`).
- Optionally add praise audio / FX on correct answers later (would be a front-end/audio task).

---

## File reference

| What | Where |
|------|------|
| Table definitions | `apps/api/db/schema.sql` |
| Question & answer content | `apps/api/db/seed.sql` |
| Session / scoring | `apps/api/src/gameService.js` |
| Clue fetch & submit | `apps/api/src/index.js` |
| Playing UI | `apps/web/src/pages/MissionPage.tsx` |
| API types (`SessionState`) | `apps/web/src/api.ts` |
