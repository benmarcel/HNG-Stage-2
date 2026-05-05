import csv from "csv-parser";
import { Readable } from "stream";
import { supabase } from "../supabase/seed";
import { uuidv7 } from "uuidv7";

interface IngestionSummary {
  total_rows: number;
  inserted: number;
  skipped: number;
  reasons: {
    duplicate_name: number;
    invalid_age: number;
    missing_fields: number;
    malformed_row: number;
  };
}

const sleep = (ms: number) => new Promise((res) => setTimeout(res, ms));

export const ingestCSV = async (
  fileBuffer: Buffer,
): Promise<IngestionSummary> => {
  const summary: IngestionSummary = {
    total_rows: 0,
    inserted: 0,
    skipped: 0,
    reasons: {
      duplicate_name: 0,
      invalid_age: 0,
      missing_fields: 0,
      malformed_row: 0,
    },
  };

  const CHUNK_SIZE = 1000;
  let chunk: object[] = [];

  

  // inserts current chunk and resets it
  const flushChunk = async () => {
  if (chunk.length === 0) return;

  const { data, error } = await supabase
    .from("profiles")
    .upsert(chunk, {
      onConflict: "name",
      ignoreDuplicates: true,
    })
    .select("id");

  if (error) {
    // A real failure (network, constraint violation on another column, etc.)
    summary.skipped += chunk.length;
  } else {
    // data contains only the rows Supabase actually inserted
    const actuallyInserted = data?.length ?? 0;
    summary.inserted += actuallyInserted;
    summary.skipped += chunk.length - actuallyInserted;
    summary.reasons.duplicate_name += chunk.length - actuallyInserted;
  }

  chunk = [];
  await sleep(10);
};

  await new Promise<void>((resolve, reject) => {
    Readable.from(fileBuffer)
      .pipe(csv())
      .on("data", async (row) => {
        summary.total_rows++;

        // validation
        if (
          !row.name ||
          !row.gender ||
          !row.country_id ||
          row.age === undefined ||
          row.gender_probability === undefined ||
          row.country_probability === undefined ||
          !row.age_group
        ) {
          summary.skipped++;
          summary.reasons.missing_fields++;
          return;
        }
        const age = Number(row.age);
        if (isNaN(age) || age < 0 || age > 120) {
          summary.skipped++;
          summary.reasons.invalid_age++;
          return;
        }

        const validAgeGroups = ["child", "teenager", "adult", "senior"];
        if (!validAgeGroups.includes(row.age_group.toLowerCase())) {
          summary.skipped++;
          summary.reasons.malformed_row++;
          return;
        }
        const validGenders = ["male", "female"];
        if (!validGenders.includes(row.gender.toLowerCase())) {
          summary.skipped++;
          summary.reasons.malformed_row++;
          return;
        }

        // push validated row to chunk
        chunk.push({
          id: uuidv7(),
          name: row.name,
          gender: row.gender.toLowerCase(),
          gender_probability: Number(row.gender_probability),
          country_name: row.country_name,
          country_id: row.country_id,
          country_probability: Number(row.country_probability),
          age,
          age_group: row.age_group.toLowerCase(),
          created_at: new Date().toISOString(),
        });

        // Flush when chunk is full mid-stream
        if (chunk.length >= CHUNK_SIZE) {
          await flushChunk();
        }
      })
      .on("end", resolve)
      .on("error", reject);
  });

  // Flush whatever is left in the final partial chunk
  await flushChunk();

  return summary;
};
