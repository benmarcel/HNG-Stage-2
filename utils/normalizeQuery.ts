import type  {ParsedFilters} from "../lib/query-parser"
export interface ProfileQuery {
  // Filters
  gender?: string;
  age_group?: string;
  country_id?: string;
  min_age?: string;
  max_age?: string;
  min_gender_probability?: string;
  min_country_probability?: string;
  // Sorting
  sort_by?: "age" | "created_at" | "gender_probability";
  order?: "asc" | "desc";
  // Pagination
  page?: string;
  limit?: string;
}

export const normalizeFilterKey = (filters: ProfileQuery): string => {
  const normalized: Record<string, string> = {};

  // Lowercase all string values so "NG" and "ng" are the same
  if (filters.country_id)
    normalized.country_id = filters.country_id.toLowerCase().trim();
  if (filters.gender) normalized.gender = filters.gender.toLowerCase().trim();

  // Normalize number fields
  if (filters.min_age !== undefined)
    normalized.min_age = String(filters.min_age);
  if (filters.max_age !== undefined)
    normalized.max_age = String(filters.max_age);
  if (filters.min_gender_probability !== undefined)
    normalized.min_gender_probability = String(filters.min_gender_probability);
  if (filters.min_country_probability !== undefined)
    normalized.min_country_probability = String(
      filters.min_country_probability,
    );
  if (filters.age_group)
    normalized.age_group = filters.age_group.toLowerCase().trim();
  // Sort keys alphabetically so key order is always the same
  return Object.keys(normalized)
    .sort()
    .map((key) => `${key}:${normalized[key]}`)
    .join("|");
};

export const normalizeSearchKey = (filters: ParsedFilters): string => {
  const normalized: Record<string, string> = {};

  // Lowercase all string values so "NG" and "ng" are the same
  if (filters.country_id)
    normalized.country_id = filters.country_id.toLowerCase().trim();
  if (filters.gender) normalized.gender = filters.gender.toLowerCase().trim();
  if (filters.age_group)
    normalized.age_group = filters.age_group.toLowerCase().trim();

  // Normalize number fields
  if (filters.min_age !== undefined)
    normalized.min_age = String(filters.min_age);
  if (filters.max_age !== undefined)
    normalized.max_age = String(filters.max_age);

  // Sort keys alphabetically so key order is always the same
  return Object.keys(normalized)
    .sort()
    .map((key) => `${key}:${normalized[key]}`)
    .join("|");
}
 // Both of these must produce the exact same string
// console.log(normalizeFilterKey({ country_id: "NG", gender: "Female", min_age: "20", max_age: "45" }))
// console.log(normalizeSearchKey({ gender: "female", max_age: 45, country_id: "NG", min_age: 20 }))
// e.g: "max_age:45|min_age:20|country_id:ng|gender:female"
