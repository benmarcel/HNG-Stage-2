
import { supabase } from "../supabase/seed";
import { AppError } from "../middleware/AppError";
import { parseNaturalQuery } from "../lib/query-parser";
/* 
 Natural Language Query (Core Feature) GET /api/profiles/search

Example:
 /api/profiles/search?q=young males from nigeria

Parse plain English queries and convert them into filters. Pagination (page, limit) applies here too.

Example mappings:
 "young males"                        →  gender=male + min_age=16 + max_age=24
 "females above 30"                   →  gender=female + min_age=30
 "people from angola"                 →  country_id=AO
 "adult males from kenya"             →  gender=male + age_group=adult + country_id=KE
 "male and female teenagers above 17" →  age_group=teenager + min_age=17

*/

export const searchProfiles = async (query: string, page = 1, limit = 10) => {
 const queryFilters = parseNaturalQuery(query);

 if (Object.keys(queryFilters).length === 0) throw new AppError("Unable to interpret query", 400);

 let queryString = supabase.from("profiles").select("*", { count: "exact" });
//  now filter the queryString based on the queryFilters
if (queryFilters.gender) queryString = queryString.eq("gender", queryFilters.gender);
if (queryFilters.age_group) queryString = queryString.eq("age_group", queryFilters.age_group);
if (queryFilters.country_id) queryString = queryString.eq("country_id", queryFilters.country_id);
if (queryFilters.min_age) queryString = queryString.gte("age", queryFilters.min_age);
if (queryFilters.max_age) queryString = queryString.lte("age", queryFilters.max_age);

// pagination logic
const from = (page - 1) * limit;
const to = from + limit - 1;

queryString = queryString.range(from, to);

 const { data, error, count } = await queryString;

 if (error) throw new AppError("server Failure", 500);
 if (!data) throw new AppError("Profile not found", 404);
 return {
   status: "success",
   metaData: {
     page: page,
     limit: limit,
     total: count,
     totalPages: Math.ceil(count ? Number(count) / limit : 1),
   },
   data: data,
 };
    
};