

export interface ParsedFilters {
  gender?: "male" | "female";
  age_group?: string;
  country_id?: string;
  min_age?: number;
  max_age?: number;
}

// Signal Dictionaries 
// Each dictionary maps every recognizable keyword/synonym to a standard value.
// Adding new synonyms here is all you ever need to do to extend language understanding.

export const GENDER_SIGNALS: Record<string, "male" | "female"> = {
  // Male signals
  male: "male", males: "male", man: "male", men: "male",
  boy: "male", boys: "male", guy: "male", guys: "male", gentleman: "male",

  // Female signals
  female: "female", females: "female", woman: "female", women: "female",
  girl: "female", girls: "female", lady: "female", ladies: "female",
};

export const AGE_GROUP_SIGNALS: Record<string, string> = {
  // child synonyms
  child: "child", children: "child",
  kid: "child", kids: "child",
  infant: "child", infants: "child",
  toddler: "child", toddlers: "child",
  // Teenager synonyms
  teen: "teenager",       teens: "teenager",
  teenager: "teenager",   teenagers: "teenager",
  teenage: "teenager",    adolescent: "teenager",
  adolescents: "teenager", youth: "teenager",
  youths: "teenager",

  // Adult synonyms
  adult: "adult",         adults: "adult",
  grown: "adult",         "grown up": "adult",
  "grown-up": "adult",    "grown-ups": "adult",

  // Middle aged
  "middle aged": "middle_aged", "middle-aged": "middle_aged",
  "middle age": "middle_aged",

  // Senior synonyms
  senior: "senior",       seniors: "senior",
  elderly: "senior",      old: "senior",
  elder: "senior",        elders: "senior",
  aged: "senior",

};

// Implied age ranges per age group: applied when no explicit min/max is given.
// This lets "teenagers" imply 13–19 without the user typing numbers.
export const AGE_GROUP_RANGES: Record<string, { min?: number; max?: number }> = {
  child:       { max: 12 },
  teenager:    { min: 13, max: 19 },
  adult:       { min: 18 },
  middle_aged: { min: 35, max: 55 },
  senior:      { min: 60 },
};

export const YOUNG_BOUND_SIGNALS: Record<string, true> = {
  young: true,
  younger: true,
  youth: true,
  youths: true,
  "young adult": true,
  "young adults": true,
};

// Preposition signals that precede numeric age modifiers
export const AGE_PREPOSITIONS: Record<string, "min" | "max"> = {
  above: "min", over: "min", older: "min",
  "older than": "min", "more than": "min", "greater than": "min",
  below: "max", under: "max", younger: "max",
  "younger than": "max", "less than": "max",
};

// Country name → ISO 3166-1 alpha-2 code
export const COUNTRY_SIGNALS: Record<string, string> = {
  // West Africa
  nigeria: "NG",
  nigerian: "NG",
  nigerians: "NG",
  naija: "NG",
  naijas: "NG",

  ghana: "GH",
  ghanaian: "GH",
  ghanaians: "GH",
  ghanean: "GH",

  senegal: "SN",
  senegalese: "SN",

  mali: "ML",
  malian: "ML",
  malians: "ML",

  togo: "TG",
  togolese: "TG",

  benin: "BJ",
  beninese: "BJ",

  liberia: "LR",
  liberian: "LR",
  liberians: "LR",

  sierraleone: "SL",
  "sierra leone": "SL",
  sierraleonean: "SL",

  gambia: "GM",
  gambian: "GM",
  gambians: "GM",

  guinea: "GN",
  guinean: "GN",
  guineans: "GN",

  "guinea bissau": "GW",
  "guinea-bissau": "GW",

  ivory: "CI",
  "ivory coast": "CI",
  "côte d'ivoire": "CI",
  ivoirian: "CI",
  ivorians: "CI",

  burkinafaso: "BF",
  "burkina faso": "BF",

  niger: "NE",
  nigerien: "NE",
  nigeriens: "NE",

  // East Africa
  kenya: "KE",
  kenyan: "KE",
  kenyans: "KE",

  uganda: "UG",
  ugandan: "UG",
  ugandans: "UG",

  tanzania: "TZ",
  tanzanian: "TZ",
  tanzanians: "TZ",

  ethiopia: "ET",
  ethiopian: "ET",
  ethiopians: "ET",

  somalia: "SO",
  somali: "SO",
  somalis: "SO",

  rwanda: "RW",
  rwandan: "RW",
  rwandans: "RW",

  burundi: "BI",
  burundian: "BI",
  burundians: "BI",

  eritrea: "ER",
  eritrean: "ER",
  eritreans: "ER",

  djibouti: "DJ",
  djiboutian: "DJ",

  sudan: "SD",
  sudanese: "SD",

  southsudan: "SS",
  "south sudan": "SS",
  southsudanese: "SS",

  // Central Africa
  cameroon: "CM",
  cameroonian: "CM",
  cameroonians: "CM",

  chad: "TD",
  chadian: "TD",
  chadians: "TD",

  gabon: "GA",
  gabonese: "GA",

  congo: "CG",
  congolese: "CG",

  drc: "CD",
  drcongo: "CD",
  "democratic republic of congo": "CD",
  "democratic republic of the congo": "CD",

  centralafricanrepublic: "CF",
  "central african republic": "CF",

  equatorialguinea: "GQ",
  "equatorial guinea": "GQ",

  // Southern Africa
  southafrica: "ZA",
  "south africa": "ZA",
  "south african": "ZA",
  "south africans": "ZA",

  angola: "AO",
  angolan: "AO",
  angolans: "AO",

  zambia: "ZM",
  zambian: "ZM",
  zambians: "ZM",

  zimbabwe: "ZW",
  zimbabwean: "ZW",
  zimbabweans: "ZW",

  botswana: "BW",
  batswana: "BW",

  namibia: "NA",
  namibian: "NA",
  namibians: "NA",

  mozambique: "MZ",
  mozambican: "MZ",
  mozambicans: "MZ",

  lesotho: "LS",
  basotho: "LS",

  eswatini: "SZ",
  swaziland: "SZ",
  swazi: "SZ",

  malawi: "MW",
  malawian: "MW",
  malawians: "MW",

  madagascar: "MG",
  malagasy: "MG",

  mauritius: "MU",
  mauritian: "MU",
  mauritians: "MU",

  // North Africa
  egypt: "EG",
  egyptian: "EG",
  egyptians: "EG",

  morocco: "MA",
  moroccan: "MA",
  moroccans: "MA",

  algeria: "DZ",
  algerian: "DZ",
  algerians: "DZ",

  tunisia: "TN",
  tunisian: "TN",
  tunisians: "TN",

  libya: "LY",
  libyan: "LY",
  libyans: "LY",

  // Extras / common abbreviations
  usa: "US",
  america: "US",
  american: "US",
  americans: "US",

  uk: "GB",
  britain: "GB",
  british: "GB",
  england: "GB",
  english: "GB",

  canada: "CA",
  canadian: "CA",
  canadians: "CA",

  india: "IN",
  indian: "IN",
  indians: "IN",

  china: "CN",
  chinese: "CN",

  brazil: "BR",
  brazilian: "BR",
  brazilians: "BR",
};


// this cleans the search query by lowercasing, trimming, and collapsing multiple spaces into one.
function normalize(input: string): string {
  return input.toLowerCase().trim().replace(/\s+/g, " ");
  // "  Young Women  " to "young women"
}

// extract the gender from the tokens by checking each token against the GENDER_SIGNALS dictionary.
function extractGender(tokens: string[]): "male" | "female" | undefined {
  for (const token of tokens) {
    if (GENDER_SIGNALS[token]) return GENDER_SIGNALS[token]; // found one, stop
  }
  return undefined; // none found
}

function extractYoungBounds(tokens: string[]): { min_age?: number; max_age?: number } {
  for (let i = 0; i < tokens.length - 1; i++) {
    const bigram = tokens[i] + " " + tokens[i + 1];
    if (YOUNG_BOUND_SIGNALS[bigram]) return { min_age: 16, max_age: 24 };
  }
  for (const token of tokens) {
    if (YOUNG_BOUND_SIGNALS[token]) return { min_age: 16, max_age: 24 };
  }
  return {};
}

function extractAgeGroup( tokens: string[]) {
  // Check two-word combos first: "middle aged"
  for (let i = 0; i < tokens.length - 1; i++) {
    const bigram = tokens[i] + " " + tokens[i+1];
    if (AGE_GROUP_SIGNALS[bigram]) return AGE_GROUP_SIGNALS[bigram];
  }
  // Then check single words
  for (const token of tokens) {
    if (AGE_GROUP_SIGNALS[token]) return AGE_GROUP_SIGNALS[token];
  }
}

// Extract country by checking bigrams first (to catch "south africa" before "africa"), then single tokens.
function extractCountry(tokens: string[]) {
  // Try "south africa", "sierra leone" first
  for (let i = 0; i < tokens.length - 1; i++) {
    const bigram = tokens[i] + " " + tokens[i+1];
    if (COUNTRY_SIGNALS[bigram]) return COUNTRY_SIGNALS[bigram];
  }
  // Then single words: "nigeria", "ghana"
  for (const token of tokens) {
    if (COUNTRY_SIGNALS[token]) return COUNTRY_SIGNALS[token];
  }
}

function extractAgeBounds(tokens: string[]): { min_age?: number; max_age?: number } {
  const bounds: { min_age?: number; max_age?: number } = {};
  const RANGE_INDICATORS = ["between", "from"];
  for (let i = 0; i < tokens.length; i++) {
    const current = tokens[i]?.toLowerCase();

    if (RANGE_INDICATORS.includes(current!)) {
      const firstNum = parseInt(tokens[i + 1]!, 10);
      const middleWord = tokens[i + 2]?.toLowerCase(); // should be "and" or "to"
      const secondNum = parseInt(tokens[i + 3]!, 10);

      if (!isNaN(firstNum) && !isNaN(secondNum)) {
        bounds.min_age = Math.min(firstNum, secondNum);
        bounds.max_age = Math.max(firstNum, secondNum);
        i += 3; // Skip the words we just consumed
        continue;
      }
    }
    // Only build the bigram if a next word actually exists
    const bigram = i < tokens.length - 1 ? `${tokens[i]} ${tokens[i + 1]}` : "";
    const bigramDir = AGE_PREPOSITIONS[bigram];

    if (bigramDir) {
      if (i + 2 >= tokens.length) continue; // no number after the bigram, skip
      const age = parseInt(tokens[i + 2]!, 10);
      if (!isNaN(age)) {
        if (bigramDir === "min") bounds.min_age = age;
        else bounds.max_age = age;
      }
      i += 2; // skip the two preposition words we already consumed
      continue;
    }

    const singleDir = tokens[i] ? AGE_PREPOSITIONS[tokens[i]!] : "";
    if (singleDir) {
      if (i + 1 >= tokens.length) continue; // no number after the single token, skip
      const age = parseInt(tokens[i + 1]!, 10);
      if (!isNaN(age)) {
        if (singleDir === "min") bounds.min_age = age;
        else bounds.max_age = age;
      }
      i += 1; // skip the number we already consumed
    }
  }

  return bounds;
}

export function parseNaturalQuery(input: string): ParsedFilters {
  const normalized = normalize(input);
  const tokens = normalized.split(" ");

  const filters: ParsedFilters = {};

  const gender     = extractGender(tokens);
  const age_group  = extractAgeGroup(tokens);
  const country    = extractCountry(tokens);
  const ageBounds  = extractAgeBounds(tokens);   // explicit "over 30", "under 25" and the between 20 and 30 or from 20 to 30 patterns
  const youngBounds = extractYoungBounds(tokens); // "young" 16–24

  if (gender)    filters.gender     = gender;
  if (age_group) filters.age_group  = age_group;
  if (country)   filters.country_id = country;

  // Merge age bounds: explicit preposition bounds take priority over young defaults
  const minAge = ageBounds.min_age ?? youngBounds.min_age;
  const maxAge = ageBounds.max_age ?? youngBounds.max_age;
  if (minAge !== undefined) filters.min_age = minAge;
  if (maxAge !== undefined) filters.max_age = maxAge;

  // Implied ranges from age_group (child/teenager/adult/senior): only fill gaps
  if (age_group && AGE_GROUP_RANGES[age_group]) {
    const implied = AGE_GROUP_RANGES[age_group];
    if (implied.min && filters.min_age === undefined) filters.min_age = implied.min;
    if (implied.max && filters.max_age === undefined) filters.max_age = implied.max;
  }

  return filters;
}

// console.log(parseNaturalQuery("yoia")) for testing unrecognized input
// console.log(parseNaturalQuery("child males"));
