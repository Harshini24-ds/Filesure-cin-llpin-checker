import Papa from "papaparse";

export type SheetData = {
  name: string;
  rows: string[][];
};

export type ParsedFile = {
  name: string;
  format: "txt" | "csv" | "xlsx";
  sheets: SheetData[];
};

const MAX_FILE_SIZE = 10 * 1024 * 1024;

// Read CSV content safely.
export function parseCSV(text: string): string[][] {
  const result = Papa.parse<string[]>(text, {
    delimiter: ",",
    header: false,
    skipEmptyLines: false,
    dynamicTyping: false,
  });

  if (result.errors.length > 0) {
    throw new Error(
      "The CSV file contains malformed data. Please check its formatting."
    );
  }

  return result.data;
}

// Read the selected file.
export async function parseFile(
  file: File
): Promise<ParsedFile> {
  if (file.size === 0) {
    throw new Error("The selected file is empty.");
  }

  if (file.size > MAX_FILE_SIZE) {
    throw new Error(
      "The file exceeds the current 10 MB upload safety limit."
    );
  }

  const extension = file.name.split(".").pop()?.toLowerCase();

  if (extension === "txt") {
    const text = (await file.text()).replace(/^\uFEFF/, "");

    return {
      name: file.name,
      format: "txt",
      sheets: [
        {
          name: "Text file",
          rows: text.split(/\r?\n/).map((line) => [line]),
        },
      ],
    };
  }

  if (extension === "csv") {
    const text = (await file.text()).replace(/^\uFEFF/, "");

    return {
      name: file.name,
      format: "csv",
      sheets: [
        {
          name: "CSV data",
          rows: parseCSV(text),
        },
      ],
    };
  }

  if (extension === "xlsx") {
    const { default: readExcelFile } = await import(
      "read-excel-file/browser"
    );

    const workbook = await readExcelFile(file);

    return {
      name: file.name,
      format: "xlsx",
      sheets: workbook.map((sheet) => ({
        name: sheet.sheet,
        rows: sheet.data.map((row) =>
          row.map((cell) =>
            cell === null || cell === undefined
              ? ""
              : cell instanceof Date
                ? cell.toISOString()
                : String(cell)
          )
        ),
      })),
    };
  }

  throw new Error(
    "Unsupported file type. Please choose TXT, CSV or XLSX."
  );
}

// Determine the number of available columns.
export function getColumnCount(rows: string[][]): number {
  return rows.reduce(
    (maximum, row) => Math.max(maximum, row.length),
    0
  );
}

// Detect commonly used identifier column headers.
export function detectIdentifierColumn(
  rows: string[][]
): number {
  const firstRow = rows[0] ?? [];

  const matches = firstRow
    .map((cell, index) => ({
      index,
      name: cell
        .trim()
        .toLowerCase()
        .replace(/[_-]+/g, " ")
        .replace(/\s+/g, " "),
    }))
    .filter(({ name }) =>
      /^(cin|llpin|cin\s*[/&]\s*llpin|identifier|corporate identity number|corporate identification number|llp identification number|llp identity number)$/.test(
        name
      )
    );

  return matches.length === 1 ? matches[0].index : -1;
}

// Identify values that resemble CINs or LLPINs.
// This is NOT the final validation.
export function looksLikeIdentifier(value: string): boolean {
  const normalized = value.trim().toUpperCase();

  const cinPattern = /^[LU]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}$/;

  const llpinPattern = /^[A-Z]{3}-?\d{4}$/;

  return (
    cinPattern.test(normalized) ||
    llpinPattern.test(normalized)
  );
}

// Suggest the most likely identifier column.
export function suggestIdentifierColumn(
  rows: string[][],
  hasHeader: boolean
): number {
  const columnCount = getColumnCount(rows);

  if (columnCount === 0) return -1;

  if (columnCount === 1) return 0;

  // Prefer a recognized header when available.
  if (hasHeader) {
    const headerColumn = detectIdentifierColumn(rows);

    if (headerColumn !== -1) {
      return headerColumn;
    }
  }

  // Examine a limited number of rows for performance.
  const sampleRows = (
    hasHeader ? rows.slice(1, 51) : rows.slice(0, 50)
  );

  const candidates: {
    column: number;
    score: number;
    matches: number;
  }[] = [];

  for (let column = 0; column < columnCount; column++) {
    const values = sampleRows
      .map((row) => row[column] ?? "")
      .filter((value) => value.trim() !== "");

    if (values.length === 0) continue;

    const matches = values.filter(
      looksLikeIdentifier
    ).length;

    const score = matches / values.length;

    if (score >= 0.6 && matches > 0) {
      candidates.push({
        column,
        score,
        matches,
      });
    }
  }

  candidates.sort(
    (a, b) => b.score - a.score || b.matches - a.matches
  );

  if (candidates.length === 0) return -1;

  // Avoid guessing when multiple columns are similarly likely.
  if (
    candidates.length > 1 &&
    candidates[0].score - candidates[1].score < 0.15
  ) {
    return -1;
  }

  return candidates[0].column;
}

// Extract the selected column without removing invalid identifiers.
export function extractColumn(
  rows: string[][],
  columnIndex: number,
  hasHeader: boolean
): { text: string; count: number } {
  const dataRows = hasHeader ? rows.slice(1) : rows;

  const values = dataRows.map(
    (row) => row[columnIndex] ?? ""
  );

  if (values.some((value) => /[\r\n]/.test(value))) {
    throw new Error(
      "A selected cell contains multiple lines. Please use one identifier per cell."
    );
  }

  const count = values.filter(
    (value) => value.trim() !== ""
  ).length;

  return {
    text: values.join("\n"),
    count,
  };
}