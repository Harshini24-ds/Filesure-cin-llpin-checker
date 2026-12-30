import { STATE_CODES } from "../data/stateCodes";
import { COMPANY_TYPES } from "../data/companyTypes";

export type IdentifierResult = {
  original: string;
  normalized: string;
  kind: "CIN" | "LLPIN" | "Unknown";
  isValid: boolean;
  errors: string[];
  details?: Record<string, string>;
};

export type CINValidationResult = IdentifierResult;

export type BulkResult = IdentifierResult & {
  lineNumber: number;
};

// CIN validation
export function validateCIN(input: string): CINValidationResult {
  const normalized = input.trim().toUpperCase();
  const errors: string[] = [];

  const listingStatus = normalized.slice(0, 1);
  const industryCode = normalized.slice(1, 6);
  const stateCode = normalized.slice(6, 8);
  const year = normalized.slice(8, 12);
  const companyType = normalized.slice(12, 15);
  const registrationNumber = normalized.slice(15, 21);

  if (normalized.length !== 21) {
    errors.push(
      `CIN must have 21 characters. Found ${normalized.length}.`
    );
  }

  if (normalized.length === 21) {
    if (!/^[LU]$/.test(listingStatus)) {
      errors.push("Position 1 must be L or U.");
    }

    if (!/^\d{5}$/.test(industryCode)) {
      errors.push("Positions 2-6 must contain 5 digits.");
    }

    if (!/^[A-Z]{2}$/.test(stateCode)) {
      errors.push("Positions 7-8 must contain 2 letters.");
    } else if (!Object.hasOwn(STATE_CODES, stateCode)) {
      errors.push(`State code ${stateCode} is not recognized.`);
    }

    if (!/^\d{4}$/.test(year)) {
      errors.push("Positions 9-12 must contain 4 digits.");
    } else {
      const incorporationYear = Number(year);
      const currentYear = new Date().getFullYear();

      if (incorporationYear === 0) {
        errors.push("Incorporation year cannot be 0000.");
      } else if (incorporationYear > currentYear) {
        errors.push(
          `Incorporation year ${year} cannot be in the future.`
        );
      }
    }

    if (!/^[A-Z]{3}$/.test(companyType)) {
      errors.push("Positions 13-15 must contain 3 letters.");
    } else if (!Object.hasOwn(COMPANY_TYPES, companyType)) {
      errors.push(
        `Company type ${companyType} is not recognized.`
      );
    }

    if (!/^\d{6}$/.test(registrationNumber)) {
      errors.push("Positions 16-21 must contain 6 digits.");
    }
  }

  const isValid = errors.length === 0;

  return {
    original: input,
    normalized,
    kind: "CIN",
    isValid,
    errors,
    details: isValid
      ? {
          Entity: "Company",
          "Listing status":
            listingStatus === "L" ? "Listed" : "Unlisted",
          State: STATE_CODES[stateCode],
          "Incorporation year": year,
          "Company type": COMPANY_TYPES[companyType],
          "Industry code": industryCode,
          "Registration number": registrationNumber,
        }
      : undefined,
  };
}

// LLPIN validation — mandatory hyphen
export function validateLLPIN(input: string): IdentifierResult {
  const normalized = input.trim().toUpperCase();
  const errors: string[] = [];

  // Do not automatically insert a missing hyphen.
  // Valid LLPIN structure: AAA-1234

  if (normalized.includes("-")) {
    const parts = normalized.split("-");

    if (parts.length !== 2) {
      errors.push("LLPIN must contain exactly one hyphen.");
    } else {
      const [prefix, number] = parts;

      if (!/^[A-Z]{3}$/.test(prefix)) {
        errors.push("LLPIN must begin with exactly 3 letters.");
      }

      if (!/^\d{4}$/.test(number)) {
        errors.push("LLPIN must end with exactly 4 digits.");
      }
    }
  } else {
    // Every LLPIN without a hyphen is invalid.
    errors.push(
      "LLPIN must use a hyphen after the first 3 letters."
    );

    if (normalized.length === 7) {
      if (!/^[A-Z]{3}$/.test(normalized.slice(0, 3))) {
        errors.push("LLPIN must begin with exactly 3 letters.");
      }

      if (!/^\d{4}$/.test(normalized.slice(3))) {
        errors.push("LLPIN must end with exactly 4 digits.");
      }
    } else if (normalized.length === 8) {
      if (!/^[A-Z]{3}$/.test(normalized.slice(0, 3))) {
        errors.push("LLPIN must begin with exactly 3 letters.");
      }

      if (!/^\d{4}$/.test(normalized.slice(4))) {
        errors.push("LLPIN must end with exactly 4 digits.");
      }
    } else {
      errors.push("Expected LLPIN format: AAA-1234.");
    }
  }

  const isValid = errors.length === 0;

  return {
    original: input,
    normalized,
    kind: "LLPIN",
    isValid,
    errors,
    details: isValid
      ? {
          Entity: "Limited Liability Partnership",
          "Listing status": "Not encoded",
          State: "Not encoded",
          "Incorporation year": "Not encoded",
          "Company type": "Not applicable",
        }
      : undefined,
  };
}

// Identify CIN or LLPIN candidates
export function validateIdentifier(
  input: string
): IdentifierResult {
  const normalized = input.trim().toUpperCase();

  if (
    normalized.length >= 12 ||
    /^[A-Z]\d{4,}/.test(normalized)
  ) {
    return validateCIN(input);
  }

  if (
    normalized.includes("-") ||
    normalized.length === 7 ||
    normalized.length === 8 ||
    /^[A-Z]{2,}\d/.test(normalized)
  ) {
    return validateLLPIN(input);
  }

  return {
    original: input,
    normalized,
    kind: "Unknown",
    isValid: false,
    errors: ["Expected a CIN or LLPIN identifier."],
  };
}

// Validate multiple identifiers, one per line
export function validateBulk(input: string): BulkResult[] {
  return input
    .split(/\r?\n/)
    .map((value, index) => ({
      value,
      lineNumber: index + 1,
    }))
    .filter(({ value }) => value.trim() !== "")
    .map(({ value, lineNumber }) => ({
      ...validateIdentifier(value),
      lineNumber,
    }));
}