# Insighta Labs: Intelligence Query Engine (Stage 2)

A high-performance demographic intelligence API that provides advanced filtering, sorting, pagination, and rule-based natural language processing for querying population data.

## Features
- **Advanced Filtering:** Combine multiple parameters (gender, age ranges, country, confidence scores(min_gender_probability, min_country_probability) ).
- **Pagination & Sorting:** Efficiently traverse records with customizable limits and orderings.
- **Natural Language Search:** A rule-based engine that translates plain English into structured database queries.
- **Performance Optimized:** Built to handle thousands of records without full-table scans.

---

## Tech Stack
- **Runtime:** [Bun]
- **language:** [typeScript]
- **Framework:** [Express]
- **Database:** [Supabase]

---

## API ENDPOINTS

### 1. Get All Profiles
`GET /api/profiles`

**Query Parameters:**
| Parameter | Type | Description |
| :--- | :--- | :--- |
| `gender` | string | `male` or `female` |
| `age_group` | string | `child`, `teenager`, `adult`, `senior` |
| `country_id` | string | ISO 2-letter code (e.g., `NG`, `KE`) |
| `min_age` | integer | Minimum age (inclusive) |
| `max_age` | integer | Maximum age (inclusive) |
| `sort_by` | string | `age`, `created_at`, or `gender_probability` |
| `order` | string | `asc` or `desc` |
| `page` | integer | Default: 1 |
| `limit` | integer | Default: 10, Max: 50 |

### 2. Natural Language Search
`GET /api/profiles/search?q=young males from nigeria`

---

##  Natural Language Parsing Logic

### Approach
The parser utilizes a **token-based keyword mapping** strategy. Instead of using heavy AI models;
The parser takes a plain English string from the query (e.g. `"young females from Nigeria"`), normalizes it by lowercasing and trimming whitespace, then splits it into an array of individual word tokens.

Those tokens are passed through four independent extractor functions, each scanning for keywords in their own signal dictionary:

- **Gender** — single-token scan. Words like `"male"`, `"man"`, `"boy"`, `"guy"` all map to `"male"`. Words like `"female"`, `"woman"`, `"girl"` map to `"female"`.

- **Age group** — tries two-word phrases first (`"middle aged"`) before falling back to single tokens (`"teen"`, `"elderly"`, `"senior"`, `"child"`). the young bound ensures that when the keyword or token young is found it maps young bound etractor function to min-age = 16 and max_age = 24.

- **Country** — same two-word-first strategy to correctly catch `"south africa"` and `"sierra leone"` before their individual words match something else.

- **Age bounds** — looks for preposition + number patterns. Also tries two-word prepositions (`"older than"`, `"less than"`) before single ones (`"above"`, `"under"`), then reads the number that follows. `"above 25"` → `min_age: 25`, `"under 60"` → `max_age: 60`.

- **Age  edge case** — if an age group is detected but no explicit age numbers are given, the parser automatically applies implied ranges — `"teenagers"` fills in `min_age: 13, max_age: 19` automatically. But explicit numbers always win — `"teenagers above 17"` gives `min_age: 17, max_age: 19`, not `min_age: 13`.

### Limitations and unhandled edge cases

- **`name` and `country_name`** — not supported. The parser has no name dictionary and no fuzzy matching, so `"show me Daniel"` returns nothing useful.

- **`country_probability` and `gender_probability`** — not supported in natural language. These are numeric thresholds that don't have natural language equivalents built into the parser.

- **Conflicting signals** — if someone types `"males and females"`, the gender extractor stops at the first match (`"male"`) and ignores the rest. There's no multi-value support.

- **Negation** — `"not Nigerian"` or `"excluding seniors"` is not handled. The parser has no concept of exclusion.

- **Typos and misspellings** — `"nigerian"` works but `"nigeran"` fails silently with no match. There's no fuzzy matching or edit-distance fallback.

- **Ambiguous words** — `"old"` maps to `"senior"` which implies `min_age: 60`. That's a reasonable default but could surprise someone who meant something different.

- **Sorting and pagination** — the natural language parser only produces filter fields. There's no way to say `"show me the youngest 5 Ghanaians"` and have it set `sort_by=age&order=asc&limit=5`.

- **Conclusion** — If the parser is not able to interpret natural language query a "400" error is thrown with the message: "Unable to interpret query"
---

## Setup & Installation

1. **Clone the repo:**
   ```bash
   git clone https://github.com/benmarcel/HNG-Stage-2.git
   ```
2. **Install dependencies:**
   ```bash
   npm install or bun install or pnpm install
   ```
3. **Environment Variables:** Create a `.env` file with:
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `PORT`
4. **Seed the Database:**
   ```bash
   cd supabase
   npm or bun run seed.ts  # Seeds the 2026 profiles from the seed_profiles.json file uncomment this line in seed.ts before running this command: // seedDb().catch((error) => {  console.error("Error seeding database:", error); });
   ```
5. **Start the server:**
   ```bash
   npm start or bun start
   ```

---

## Database Schema (Exact Requirements)
| Field | Type |
| :--- | :--- |
| `id` | UUID v7 (Primary Key) |
| `name` | VARCHAR (Unique) |
| `gender` | VARCHAR |
| `gender_probability` | FLOAT |
| `age` | INT |
| `age_group` | VARCHAR |
| `country_id` | VARCHAR(2) |
| `country_name` | VARCHAR |
| `country_probability` | FLOAT |
| `created_at` | TIMESTAMP (UTC) |




