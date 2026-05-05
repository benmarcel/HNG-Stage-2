# Insighta Labs: Intelligence Query Engine (Stage 2)

A high-performance demographic intelligence API that provides advanced filtering, sorting, pagination, and rule-based natural language processing for querying population data at scale.

## Features

- **Advanced Filtering:** Combine multiple parameters (gender, age ranges, country, confidence scores — `min_gender_probability`, `min_country_probability`).
- **Pagination & Sorting:** Efficiently traverse records with customizable limits and orderings.
- **Natural Language Search:** A rule-based engine that translates plain English into structured database queries without any external LLM dependency.
- **Bulk CSV Ingestion:** Streaming chunked inserts with per-row validation, skip-reason tracking, and database-level deduplication.
- **Performance Optimized:** Composite indexes on filter columns, in-memory query caching, and estimated counts eliminate full-table scans at 50M+ records.
- **GitHub OAuth Authentication:** Secure OAuth 2.0 flow with PKCE support for CLI clients and cookie-based sessions for web clients.
- **Role-Based Access Control:** Admins can ingest data; analysts can query and export results as CSV.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| Runtime | Bun |
| Language | TypeScript |
| Framework | Express |
| Database | Supabase (PostgreSQL) |
| Auth | GitHub OAuth 2.0 + JWT |
| Caching | node-cache (in-memory) |

---

## API Endpoints

### Authentication

#### Start GitHub OAuth
`GET /api/auth/github`

Generates a GitHub OAuth URL with a cryptographically random state value. Supports both web and CLI sources.

**Query Parameters:**
| Parameter | Type | Description |
| :--- | :--- | :--- |
| `source` | string | `web` or `cli` |
| `challenge` | string | PKCE challenge (CLI only) |
| `redirect_to` | string | Post-auth redirect URL (optional) |

#### GitHub OAuth Callback
`GET /api/auth/callback`

Handles the GitHub redirect, exchanges the code for tokens, syncs the user to the database, and returns access and refresh tokens.

#### CLI Token Exchange
`POST /api/v1/auth/cli/token`

Verifies the PKCE challenge and exchanges a one-time code for tokens. One-time codes expire after 5 minutes.

**Request body:**
```json
{
  "code": "<one_time_code>",
  "code_verifier": "<pkce_verifier>"
}
```

#### Refresh Access Token
`POST /api/v1/auth/token/refresh`

Issues a new 15-minute access token from a valid 7-day refresh token.

---

### Profiles

### 1. Get All Profiles
`GET /api/v1/profiles`

Returns a paginated, filtered, and sorted list of profiles. All parameters are optional and combinable.

**Query Parameters:**
| Parameter | Type | Description |
| :--- | :--- | :--- |
| `gender` | string | `male` or `female` |
| `age_group` | string | `child`, `teenager`, `adult`, `senior` |
| `country_id` | string | ISO 2-letter code (e.g., `NG`, `KE`) |
| `min_age` | integer | Minimum age (inclusive) |
| `max_age` | integer | Maximum age (inclusive) |
| `min_gender_probability` | float | Minimum gender confidence score |
| `min_country_probability` | float | Minimum country confidence score |
| `sort_by` | string | `age`, `created_at`, or `gender_probability` |
| `order` | string | `asc` or `desc` (default: `desc`) |
| `page` | integer | Default: `1` |
| `limit` | integer | Default: `10`, Max: `50` |

**Example:**
```
GET /api/v1/profiles?gender=female&age_group=adult&country_id=NG&sort_by=age&order=asc&page=1&limit=20
```

---

### 2. Natural Language Search
`GET /api/v1/profiles/search?q=`

Translates a plain English query into structured filters and returns matching profiles.

**Example queries:**
```
GET /api/v1/profiles/search?q=young males from nigeria
GET /api/v1/profiles/search?q=elderly women in south africa
GET /api/v1/profiles/search?q=adult males above 30
GET /api/v1/profiles/search?q=teenagers from kenya
```

---

### 3. Bulk CSV Ingestion
`POST /api/v1/profiles/upload`

**Role required:** `admin`

Accepts a CSV file upload and streams it into the database in chunks of 1,000 rows. Duplicate names are handled at the database level via a unique constraint — no pre-fetching required. Returns a full ingestion summary on completion.

**Request:** `multipart/form-data` with a `file` field containing the CSV.

**Required CSV columns:**
`name`, `gender`, `gender_probability`, `age`, `age_group`, `country_id`, `country_name`, `country_probability`

**Response:**
```json
{
  "total_rows": 5000,
  "inserted": 4821,
  "skipped": 179,
  "reasons": {
    "duplicate_name": 120,
    "invalid_age": 31,
    "missing_fields": 18,
    "malformed_row": 10
  }
}
```

**Validation rules applied per row:**
- All required fields must be present and non-empty
- `age` must be a valid integer between 0 and 120
- `age_group` must be one of: `child`, `teenager`, `adult`, `senior`
- `gender` must be one of: `male`, `female`
- Duplicate `name` values are rejected at the database level via `ON CONFLICT DO NOTHING`

---

### 4. Export Profiles as CSV
`GET /api/v1/profiles/export` or `/api/v1/profiles/search/export`

**Role required:** `analyst`

Exports the current filtered profile set as a downloadable CSV file. Accepts the same query parameters as `GET /api/profiles` and `GET /api/profiles/search` .

---

## Natural Language Parsing Logic

### Approach

The parser uses a **token-based keyword mapping** strategy with no external AI dependency. It takes a plain English string, normalises it by lowercasing and trimming whitespace, then splits it into individual word tokens.

Those tokens are passed through four independent extractor functions, each scanning for keywords against their own signal dictionary:

- **Gender** — single-token scan. Words like `male`, `man`, `boy`, `guy` all map to `"male"`. Words like `female`, `woman`, `girl` map to `"female"`.

- **Age group** — tries two-word phrases first (`"middle aged"`) before falling back to single tokens (`"teen"`, `"elderly"`, `"senior"`, `"child"`). When the token `"young"` is detected, the young-bound extractor maps it to `min_age: 16, max_age: 24`.

- **Country** — uses the same two-word-first strategy to correctly catch multi-word names like `"south africa"` and `"sierra leone"` before their individual tokens match something else.

- **Age bounds** — looks for preposition + number patterns, trying two-word prepositions (`"older than"`, `"less than"`) before single ones (`"above"`, `"under"`), then reads the number that follows. `"above 25"` → `min_age: 25`, `"under 60"` → `max_age: 60`.

- **Age edge case** — if an age group is detected but no explicit age numbers are given, the parser automatically applies implied ranges: `"teenagers"` fills in `min_age: 13, max_age: 19`. Explicit numbers always win — `"teenagers above 17"` gives `min_age: 17, max_age: 19`, not `min_age: 13`.

### Known Limitations

| Limitation | Detail |
| :--- | :--- |
| `name` / `country_name` | Not supported — no name dictionary or fuzzy matching |
| Probability filters | `country_probability` and `gender_probability` have no natural language equivalent |
| Conflicting signals | `"males and females"` stops at the first match — no multi-value support |
| Negation | `"not Nigerian"` or `"excluding seniors"` is not handled |
| Typos | `"nigeran"` fails silently — no fuzzy matching or edit-distance fallback |
| Sorting and pagination | The parser only produces filter fields — `"youngest 5 Ghanaians"` won't set `sort_by` or `limit` |

If the parser cannot interpret the query at all, a `400` error is returned with the message: `"Unable to interpret query"`.

---

## Performance Design

### Composite Indexing

Rather than indexing each filter column individually, the system uses composite indexes aligned to the actual query patterns the API produces. Individual single-column indexes force the query planner to pick one index and filter remaining conditions in memory. Composite indexes allow Postgres to satisfy multiple filter conditions in a single B-tree lookup.

```sql
-- covers combined geographic and demographic filters
CREATE INDEX idx_profiles_country_gender_age
ON profiles (country_id, gender, age_group);

-- covers age range queries with probability floor filters
CREATE INDEX idx_profiles_age_probs
ON profiles (age, gender_probability, country_probability);

-- covers default sort order on all paginated queries
CREATE INDEX idx_profiles_created_at
ON profiles (created_at DESC);
```

The trade-off is write amplification: each inserted row updates three index structures in addition to the main table. At the ingestion chunk size of 1,000 rows this adds roughly 8–12ms per flush — acceptable within the 10ms back-pressure sleep already built into the ingestion loop.

### Query Caching

Repeated queries with identical parameters are served from an in-memory cache keyed on a deterministic normalisation of the query parameters — parameter ordering from HTTP clients is not guaranteed, so keys are sorted before serialisation to ensure `?gender=male&age_group=adult` and `?age_group=adult&gender=male` share the same cache entry.

Cache TTL is set to 30 minutes, aligning with the eventual consistency window allowed by the batch ingestion model. New data may take up to 30 minutes to appear in cached query results after ingestion completes.

### Database-Level Deduplication

Ingestion deduplication is handled entirely by the database via a `UNIQUE` constraint on the `name` column and an `ON CONFLICT DO NOTHING` upsert strategy. The previous approach of pre-fetching all existing names into a Node.js `Set` was replaced because at 50M+ records it would load tens of millions of strings into heap memory before a single CSV row is processed — making ingestion non-functional at the target scale. The database B-tree index lookup for conflict detection is O(log n) regardless of table size.

---

## Authentication Design

### Web Flow

1. Client calls `GET /api/auth/github?source=web`
2. Server generates a random state, stores metadata in cache with a 5-minute TTL, and returns the GitHub OAuth URL
3. User completes GitHub login; GitHub redirects to `/api/auth/github/callback`
4. Server validates state (one-time use — deleted immediately on retrieval), exchanges code for GitHub token, fetches user profile, upserts user to database, and sets access + refresh tokens as HTTP-only cookies

### CLI Flow

The CLI cannot store a client secret safely. PKCE (Proof Key for Code Exchange) replaces the secret with a per-request cryptographic challenge:

1. CLI generates a random `codeVerifier` and hashes it to a `challenge` (SHA-256, base64url)
2. CLI calls `GET /api/auth/github?source=cli&challenge=<challenge>`
3. After GitHub redirects, the server stores the token payload under a one-time code in cache
4. CLI calls `POST /api/auth/cli/token` with the code and original `codeVerifier`
5. Server hashes the verifier, compares to stored challenge, and releases tokens only on match

### Token Lifecycle

| Token | Expiry | Purpose |
| :--- | :--- | :--- |
| Access token | 15 minutes | Authenticates API requests via `Authorization: Bearer` header |
| Refresh token | 7 days | Exchanges for a new access token at `/api/auth/refresh` |
| OAuth state | 5 minutes | One-time CSRF protection for the OAuth redirect |
| CLI one-time code | 5 minutes | One-time PKCE token exchange |

---

## Setup & Installation

1. **Clone the repo:**
   ```bash
   git clone https://github.com/benmarcel/HNG-Stage-2.git
   ```

2. **Install dependencies:**
   ```bash
   bun install
   # or: npm install / pnpm install
   ```

3. **Environment variables:** Create a `.env` file with the following:
   ```env
   SUPABASE_URL=
   SUPABASE_ANON_KEY=
   SUPABASE_SERVICE_ROLE_KEY=
   PORT=
   GITHUB_CLIENT_ID=
   GITHUB_CLIENT_SECRET=
   JWT_SECRET=
   REFRESH_TOKEN_SECRET=
   ```

4. **Seed the database:**
   ```bash
   cd supabase
   bun run seed.ts
   # Uncomment seedDb().catch(...) in seed.ts before running
   ```

5. **Start the server:**
   ```bash
   bun start
   ```

---

## Database Schema

| Field | Type | Notes |
| :--- | :--- | :--- |
| `id` | UUID v7 | Primary key |
| `name` | VARCHAR | Unique |
| `gender` | VARCHAR | `male` or `female` |
| `gender_probability` | FLOAT | |
| `age` | INT | |
| `age_group` | VARCHAR | `child`, `teenager`, `adult`, `senior` |
| `country_id` | VARCHAR(2) | ISO 3166-1 alpha-2 |
| `country_name` | VARCHAR | |
| `country_probability` | FLOAT | |
| `created_at` | TIMESTAMP | UTC |

### Users Schema

| Field | Type | Notes |
| :--- | :--- | :--- |
| `id` | UUID v7 | Primary key |
| `github_id` | VARCHAR | Unique |
| `username` | VARCHAR | |
| `email` | VARCHAR | Nullable |
| `role` | VARCHAR | `admin` or `analyst` |
| `refresh_token` | VARCHAR | Nullable |
| `created_at` | TIMESTAMP | UTC |