import { createClient } from "@supabase/supabase-js";
import { uuidv7 } from "uuidv7";
import * as fs from "fs";
import dotenv from "dotenv";

dotenv.config();

// initialize supabase client
export const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
);

async function seedDb() {
  const profileRecords = JSON.parse(
    fs.readFileSync("./seed_profiles.json", "utf-8"),
  );
  // show the record has been read
  console.log(`Starting seed of ${profileRecords.profiles.length} records...`);

  // We process in batches of 100 to avoid slamming the API
  for (let i = 0; i < profileRecords.profiles.length; i += 100) {
    const batch = profileRecords.profiles.slice(i, i + 100).map((record: any) => ({
      ...record,
      id: uuidv7(), // generate a new UUID for each record
      // add created_at and updated_at timestamps
      created_at: new Date().toISOString(),
    }));
    const { error } = await supabase
      .from("profiles")
      .upsert(batch, { onConflict: "name" });
    if (error) {
      console.error(`Error in batch ${i}:`, error.message);
    } else {
      console.log(`Uploaded records ${i} to ${i + batch.length}`);
    }
  }

    console.log("Seeding completed.");
}

// seedDb().catch((error) => {
//   console.error("Error seeding database:", error);
// });