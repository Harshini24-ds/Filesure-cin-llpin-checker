
import { describe, expect, it } from "vitest";
import { validateCIN } from "../src/lib/validation";

describe("CIN format validation", () => {

  it("accepts a structurally correct CIN", () => {
    const result = validateCIN("L17110MH1973PLC019786");
    expect(result.isValid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it("rejects a CIN with the wrong length", () => {
    const result = validateCIN("L17110MH1973PLC01978");
    expect(result.isValid).toBe(false);
    expect(result.errors[0]).toContain("21 characters");
  });

  it("rejects an invalid listing character", () => {
    const result = validateCIN("X17110MH1973PLC019786");
    expect(result.isValid).toBe(false);
    expect(result.errors).toContain(
      "Position 1 must be L or U."
    );
  });

  it("accepts lowercase input after normalization", () => {
    const result = validateCIN("l17110mh1973plc019786");
    expect(result.normalized).toBe("L17110MH1973PLC019786");
    expect(result.isValid).toBe(true);
  });

  it("reports multiple independent format errors", () => {
    const result = validateCIN("XABCDEMH1973PLC019786");
    expect(result.isValid).toBe(false);
    expect(result.errors).toHaveLength(2);
  });

  it("accepts a recognized state code", () => {
    const result = validateCIN("U12345TN2020PTC123456");
    expect(result.isValid).toBe(true);
  });

  it("rejects an unknown state code", () => {
    const result = validateCIN("U12345ZZ2020PTC123456");
    expect(result.isValid).toBe(false);
    expect(result.errors).toContain(
      "State code ZZ is not recognized."
    );
  });

  it("accepts a historical incorporation year", () => {
    const result = validateCIN("L17110MH1973PLC019786");
    expect(result.isValid).toBe(true);
  });

  it("rejects incorporation year 0000", () => {
    const result = validateCIN("U12345TN0000PTC123456");
    expect(result.isValid).toBe(false);
    expect(result.errors).toContain(
      "Incorporation year cannot be 0000."
    );
  });

  it("rejects a future incorporation year", () => {
    const futureYear = new Date().getFullYear() + 1;
    const result = validateCIN(
      `U12345TN${futureYear}PTC123456`
    );

    expect(result.isValid).toBe(false);
    expect(result.errors).toContain(
      `Incorporation year ${futureYear} cannot be in the future.`
    );
  });

  it("accepts a private company code", () => {
    const result = validateCIN("U12345TN2020PTC123456");
    expect(result.isValid).toBe(true);
  });

  it("accepts a one person company code", () => {
    const result = validateCIN("U12345TN2020OPC123456");
    expect(result.isValid).toBe(true);
  });

  it("rejects an unknown company type", () => {
    const result = validateCIN("U12345TN2020XYZ123456");
    expect(result.isValid).toBe(false);
    expect(result.errors).toContain(
      "Company type XYZ is not recognized."
    );
  });

});
