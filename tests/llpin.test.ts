import { describe, expect, it } from "vitest";

import {
  validateLLPIN,
  validateIdentifier,
  validateBulk,
} from "../src/lib/validation";

describe("LLPIN and bulk validation", () => {

  it("accepts a standard LLPIN", () => {
    expect(validateLLPIN("AAA-1234").isValid).toBe(true);
  });

  it("rejects an LLPIN without a mandatory hyphen", () => {
    const result = validateLLPIN("ABC1234");

    expect(result.isValid).toBe(false);
    expect(result.normalized).toBe("ABC1234");

    expect(result.errors).toContain(
      "LLPIN must use a hyphen after the first 3 letters."
    );
  });

  it("normalizes lowercase LLPINs", () => {
    const result = validateLLPIN("aaa-1234");

    expect(result.normalized).toBe("AAA-1234");
    expect(result.isValid).toBe(true);
  });

  it("rejects letters in the numeric section", () => {
    expect(validateLLPIN("AAA-12B4").isValid).toBe(false);
  });

  it("rejects an incorrect separator", () => {
    expect(validateLLPIN("AAA_1234").isValid).toBe(false);
  });

  it("rejects an incomplete LLPIN", () => {
    expect(validateLLPIN("AAA-123").isValid).toBe(false);
  });

  it("identifies CIN correctly", () => {
    const result = validateIdentifier(
      "L17110MH1973PLC019786"
    );

    expect(result.kind).toBe("CIN");
    expect(result.details?.State).toBe("Maharashtra");
  });

  it("identifies LLPIN correctly", () => {
    expect(validateIdentifier("AAA-1234").kind).toBe("LLPIN");
  });

  it("rejects unsupported input", () => {
    expect(validateIdentifier("hello").isValid).toBe(false);
  });

  it("validates mixed inputs and ignores blank lines", () => {
    const results = validateBulk(
      "L17110MH1973PLC019786\n\nAAA-1234\nAAA-12B4"
    );

    expect(results).toHaveLength(3);

    expect(results.filter((r) => r.isValid))
      .toHaveLength(2);

    expect(results[1].lineNumber).toBe(3);
  });

  it("preserves duplicate identifiers", () => {
    const results = validateBulk("AAA-1234\nAAA-1234");

    expect(results).toHaveLength(2);
  });

  it("rejects missing hyphens during bulk validation", () => {
    const results = validateBulk(
      "AAA-1234\nAAA1234\nL17110MH1973PLC019786"
    );

    expect(results).toHaveLength(3);

    expect(results.filter((r) => r.isValid))
      .toHaveLength(2);

    expect(results[1].kind).toBe("LLPIN");
    expect(results[1].isValid).toBe(false);
    expect(results[1].normalized).toBe("AAA1234");
    expect(results[1].lineNumber).toBe(2);

    expect(results[1].errors).toContain(
      "LLPIN must use a hyphen after the first 3 letters."
    );
  });

});