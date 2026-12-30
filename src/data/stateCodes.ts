/**
 * CIN state/registration-jurisdiction codes.
 *
 * Primary reference: Ministry of Corporate Affairs, Monthly Information
 * Bulletin (June 2024), Table 13, "List of State Abbreviations":
 * https://www.mca.gov.in/bin/dms/getdocument?mds=ufb472J7Xw4%252BNuStNOdCTQ%253D%253D&type=open
 *
 * Legacy/alternative codes are retained separately below because historical
 * CINs may contain Registrar-specific codes not in the MCA state summary.
 * This mapping checks recognizable codes, not company existence or validity
 * in MCA's company registry.
 */
export const STATE_CODES: Record<string, string> = {
  // MCA June 2024 list (Table 13)
  AP: "Andhra Pradesh",
  AR: "Arunachal Pradesh",
  AS: "Assam",
  BR: "Bihar",
  CG: "Chhattisgarh",
  GA: "Goa",
  GJ: "Gujarat",
  HR: "Haryana",
  HP: "Himachal Pradesh",
  JK: "Jammu and Kashmir",
  JH: "Jharkhand",
  KA: "Karnataka",
  KL: "Kerala",
  MP: "Madhya Pradesh",
  MH: "Maharashtra",
  MN: "Manipur",
  ML: "Meghalaya",
  MZ: "Mizoram",
  NL: "Nagaland",
  OD: "Odisha",
  PB: "Punjab",
  RJ: "Rajasthan",
   SK: "Sikkim",
  TN: "Tamil Nadu",
  TR: "Tripura",
  UK: "Uttarakhand",
  UP: "Uttar Pradesh",
  WB: "West Bengal",
  AN: "Andaman and Nicobar Islands",
  CH: "Chandigarh",
  DH: "Dadra and Nagar Haveli",
  DD: "Daman and Diu",
  DL: "Delhi",
  LD: "Lakshadweep",
  TS: "Telangana",

  // Additional historical / alternate codes found in CIN references.
  // Preserve these to avoid rejecting older CINs based only on current state names.
  OR: "Odisha (historical code: Orissa)",
  PY: "Puducherry (historical code: Pondicherry)",
  PN: "Maharashtra (Registrar of Companies, Pune)",
};

/** Look up a two-character jurisdiction code without a series of if-statements. */
export function getStateName(code: string): string | undefined {
  const normalized = code.trim().toUpperCase();
  return Object.hasOwn(STATE_CODES, normalized)
    ? STATE_CODES[normalized]
    : undefined;
}
