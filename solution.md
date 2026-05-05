## Query Performance
- At first, I added separate indexes to many columns thinking that would make queries faster, but at large scale (50M+ rows) that doesn’t work well because the database usually uses only one index per query. So if a query filters by multiple things (like country, gender, and age group), it uses one index and then scans the rest manually, which is slow. I fixed this by creating composite indexes that combine commonly used columns (like country + gender + age group), allowing the database to filter everything in one step and return results much faster.

- Added node-cache with 5 minute TTL (time to live) which was used to cache auth data and frequently filter and search query to prevent hitting the database on every request. node-cache will be replaced with redis when we upgrade infrastructure from single server to multiple servers

- Perfomance metrics before vs after indexing and query optimization from { count: "exact" } to { count: "estimated" } :

| Query Type     | Before  | After  | Change        |
|----------------|---------|--------|---------------|
| Filter Query   | ~361ms  | 282ms  | ~21% faster   |
| Search Query   | 5740ms  | 249ms  | ~96% faster   |

## Query Normalization
- Keys sorted alphabetically, values lowercased
- "Nigerian females 20-45" and "Women aged 20-45 in Nigeria" → same key
- Deterministic, no use of AI

## CSV Ingestion
- Streaming with csv-parser — never loads full file into memory
- Batch inserts of 1000 rows — not row by row
- 10 melliseconds delay between chunks to protect read performance
- Bad rows skipped individually, upload never aborts entirely
- Partial inserts persist on failure — no rollback by design
- Full upload report is sent back to the user
