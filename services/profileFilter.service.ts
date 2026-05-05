import { supabase } from "../supabase/seed";
import { AppError } from "../middleware/AppError";
import { type ProfileQuery, normalizeFilterKey } from "../utils/normalizeQuery";
import  queryCache  from "../lib/cache";

// Get All Profiles GET /api/profiles
// Supports filtering, sorting, and pagination in a single request.
/* 
Supported filters:
 gender
 age_group
 country_id
 min_age
 max_age
 min_gender_probability
 min_country_probability
Sorting: sort_by → age | created_at | gender_probability Order: order → asc | desc
Pagination: page (default: 1), limit (default: 10, max: 50)

*/

export const filterProfiles = async (query: ProfileQuery) => {
  // if query is provided validate the query parameters to ensure that only allowed parameters are processed. This is a crucial step to prevent potential security issues and ensure that the application behaves as expected when receiving unexpected input.
  const ALLOWED_QUERY_PARAMS = new Set([
    "gender",
    "age_group",
    "country_id",
    "min_age",
    "max_age",
    "min_gender_probability",
    "min_country_probability",

    "sort_by",
    "order",

    "page",
    "limit",
  ]);

  const queryKeys = Object.keys(query);

  const invalidParams = queryKeys.filter(
    (key) => !ALLOWED_QUERY_PARAMS.has(key),
  );

  if (invalidParams.length > 0)
    throw new AppError("Invalid query parameters", 400);

  // check if parameters are of the correct type and format. For example, ensure that min_age and max_age, min_gender_probability and min_country_probability are valid integers, . This helps to prevent errors when building the database query and ensures that the application behaves predictably.
  if (query.min_age && isNaN(parseInt(query.min_age, 10))) {
    throw new AppError("Invalid parameter type", 422);
  }
  if (query.max_age && isNaN(parseInt(query.max_age, 10))) {
    throw new AppError("Invalid parameter type", 422);
  }
  if (
    query.min_country_probability &&
    isNaN(parseInt(query.min_country_probability, 10))
  ) {
    throw new AppError("Invalid parameter type", 422);
  }
  if (
    query.min_gender_probability &&
    isNaN(parseInt(query.min_gender_probability, 10))
  ) {
    throw new AppError("Invalid parameter type", 422);
  }

  // Whitelisting prevents SQL injection and accidental column exposure.
  const ALLOWED_SORT_COLUMNS = new Set([
    "age",
    "created_at",
    "gender_probability",
  ]);
  const ALLOWED_ORDER = new Set(["asc", "desc"]);
  const MAX_LIMIT = 50;

  // this ensures that when invalid page value is provided the page defaults to page 1
  const page = Math.max(1, parseInt(query.page ?? "1", 10) || 1);

  // if limit is not provided default to 10 and this also ensures that the limit never exceeds the maximum limit (50)
  const limit = Math.min(
    MAX_LIMIT,
    Math.max(1, parseInt(query.limit ?? "10", 10) || 10),
  );
  //   pagination logic
  const from = (page - 1) * limit;
  const to = from + limit - 1;

  const sortBy = ALLOWED_SORT_COLUMNS.has(query.sort_by ?? "")
    ? query.sort_by!
    : "created_at";

  const order = ALLOWED_ORDER.has(query.order ?? "") ? query.order! : "desc";


  // generate a cache key based on the query parameters. This allows us to store and retrieve results for specific queries, improving performance for repeated queries with the same parameters.
  const cacheKey = normalizeFilterKey(query);
  const cachedResult = queryCache.get(cacheKey);
  if (cachedResult) {
    console.log("Cache hit for key:", cacheKey);
    return cachedResult;
  }
  //   build up query string
  let queryString = supabase.from("profiles").select("*", { count: "estimated" });

  // filter by

  if (query.age_group)
    queryString = queryString.eq("age_group", query.age_group);
  if (query.country_id)
    queryString = queryString.eq("country_id", query.country_id);
  if (query.gender) queryString = queryString.eq("gender", query.gender);
  if (query.min_age)
    queryString = queryString.gte("age", parseInt(query.min_age, 10));
  if (query.max_age)
    queryString = queryString.lte("age", parseInt(query.max_age, 10));
  if (query.min_country_probability)
    queryString = queryString.gte(
      "country_probability",
      parseInt(query.min_country_probability, 10),
    );
  if (query.min_gender_probability)
    queryString = queryString.gte(
      "gender_probability",
      parseInt(query.min_gender_probability, 10),
    );

  //   sort by
  queryString = queryString.order(sortBy, { ascending: order === "asc" });

  //   pagination this limit the number of records that is returned
  queryString = queryString.range(from, to);

  const start = Date.now();
  //   now query the data base
  const { data, error, count } = await queryString;
  // store the result in cache for future requests with the same parameters. This can significantly improve performance for frequently executed queries.
  queryCache.set(cacheKey, {
    status: "success",
    metaData: {
      page: page,
      limit: limit,
      total: count,
      totalPages: Math.ceil(count ? Number(count) / limit : 1),
    },
    data: data,
  });

  // to check performance we log the time it takes to execute the query. This can help identify slow queries and optimize them for better performance.
  console.log(`Query took: ${Date.now() - start}ms`);
  if (error) throw new AppError("server failure", 500);
  if (!data) throw new AppError("Profile not found", 404);
  return {
    status: "success",
    metaData: {
      page: page,
      limit: limit,
      total: count,
      totalPages: Math.ceil(count ? Number(count) / limit : 1),
    },
    data,
  };
};
