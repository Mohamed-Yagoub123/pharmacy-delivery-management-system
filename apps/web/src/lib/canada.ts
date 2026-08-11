export const CANADIAN_PROVINCES = [
  { code: "AB", name: "Alberta" },
  { code: "BC", name: "British Columbia" },
  { code: "MB", name: "Manitoba" },
  { code: "NB", name: "New Brunswick" },
  { code: "NL", name: "Newfoundland and Labrador" },
  { code: "NS", name: "Nova Scotia" },
  { code: "NT", name: "Northwest Territories" },
  { code: "NU", name: "Nunavut" },
  { code: "ON", name: "Ontario" },
  { code: "PE", name: "Prince Edward Island" },
  { code: "QC", name: "Quebec" },
  { code: "SK", name: "Saskatchewan" },
  { code: "YT", name: "Yukon" },
] as const;

export type ProvinceCode = (typeof CANADIAN_PROVINCES)[number]["code"];

/** Major cities by province/territory for quick selection */
export const CITIES_BY_PROVINCE: Record<ProvinceCode, string[]> = {
  AB: ["Calgary", "Edmonton", "Red Deer", "Lethbridge", "St. Albert", "Medicine Hat"],
  BC: ["Vancouver", "Victoria", "Burnaby", "Surrey", "Richmond", "Kelowna", "Abbotsford"],
  MB: ["Winnipeg", "Brandon", "Steinbach", "Thompson"],
  NB: ["Moncton", "Saint John", "Fredericton", "Dieppe", "Miramichi"],
  NL: ["St. John's", "Mount Pearl", "Corner Brook", "Conception Bay South"],
  NS: ["Halifax", "Dartmouth", "Sydney", "Truro", "New Glasgow"],
  NT: ["Yellowknife", "Hay River", "Inuvik"],
  NU: ["Iqaluit", "Rankin Inlet", "Arviat"],
  ON: [
    "Ottawa",
    "Toronto",
    "Mississauga",
    "Brampton",
    "Hamilton",
    "London",
    "Markham",
    "Vaughan",
    "Kitchener",
    "Windsor",
    "Richmond Hill",
    "Oakville",
    "Burlington",
    "Oshawa",
    "Barrie",
    "Kingston",
    "Guelph",
    "Cambridge",
    "Waterloo",
    "Thunder Bay",
    "Sudbury",
  ],
  PE: ["Charlottetown", "Summerside", "Stratford", "Cornwall"],
  QC: [
    "Montreal",
    "Quebec City",
    "Laval",
    "Gatineau",
    "Longueuil",
    "Sherbrooke",
    "Saguenay",
    "Trois-Rivières",
    "Terrebonne",
  ],
  SK: ["Saskatoon", "Regina", "Prince Albert", "Moose Jaw"],
  YT: ["Whitehorse", "Dawson City", "Watson Lake"],
};

export function citiesForProvince(province?: string | null) {
  if (!province) return [];
  const code = province.toUpperCase() as ProvinceCode;
  return CITIES_BY_PROVINCE[code] || [];
}
