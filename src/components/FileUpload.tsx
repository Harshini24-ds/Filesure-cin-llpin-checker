import { useEffect, useMemo, useRef, useState } from "react";
import { Upload, FileSpreadsheet, AlertCircle, CheckCircle2 } from "lucide-react";
import {
  parseFile,
  getColumnCount,
  detectIdentifierColumn,
  suggestIdentifierColumn,
  extractColumn,
} from "../lib/fileParser";
import type { ParsedFile } from "../lib/fileParser";

type Props = {
  onImport: (text: string, fileName: string) => void;
};

export default function FileUpload({ onImport }: Props) {
  const [parsed, setParsed] = useState<ParsedFile | null>(null);
  const [sheetIndex, setSheetIndex] = useState(0);
  const [columnIndex, setColumnIndex] = useState(-1);
  const [hasHeader, setHasHeader] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const requestId = useRef(0);

  useEffect(() => {
    return () => {
      requestId.current += 1;
    };
  }, []);

  const rows = useMemo(() => parsed?.sheets[sheetIndex]?.rows ?? [], [parsed, sheetIndex]);
  const columnCount = useMemo(() => getColumnCount(rows), [rows]);
  const suggestedColumn = useMemo(
    () => parsed?.format === "txt" ? 0 : suggestIdentifierColumn(rows, hasHeader),
    [parsed, rows, hasHeader]
  );
  const extracted = useMemo(() => {
    if (columnIndex < 0) return { text: "", count: 0, error: "" };
    try {
      return { ...extractColumn(rows, columnIndex, hasHeader), error: "" };
    } catch (err) {
      return {
        text: "",
        count: 0,
        error: err instanceof Error ? err.message : "Unable to extract identifiers.",
      };
    }
  }, [rows, columnIndex, hasHeader]);

  function selectSheet(file: ParsedFile, index: number) {
    const sheetRows = file.sheets[index]?.rows ?? [];
    const detectedHeader = file.format !== "txt" && detectIdentifierColumn(sheetRows) >= 0;
    const suggested = file.format === "txt" ? 0 : suggestIdentifierColumn(sheetRows, detectedHeader);
    setSheetIndex(index);
    setHasHeader(detectedHeader);
    setColumnIndex(suggested);
  }

  async function handleFile(file: File) {
    const id = ++requestId.current;
    setLoading(true);
    setError("");
    setParsed(null);
    try {
      const result = await parseFile(file);
      if (id !== requestId.current) return;
      if (result.sheets.length === 0) throw new Error("No worksheets were found.");
      setParsed(result);
      selectSheet(result, 0);
    } catch (err) {
      if (id !== requestId.current) return;
      setError(err instanceof Error ? err.message : "Unable to read the selected file.");
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }

  return (
    <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
      <label className="flex cursor-pointer flex-col items-center gap-3 rounded-xl border-2 border-dashed border-slate-300 bg-white p-6 text-center hover:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-300">
        <Upload className="h-7 w-7 text-indigo-600" aria-hidden="true" />
        <span className="font-semibold text-indigo-900">Choose a file</span>
        <span className="text-xs text-slate-600">TXT, CSV or Excel (.xlsx)</span>
        <input
          type="file"
          accept=".txt,.csv,.xlsx"
          className="sr-only"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void handleFile(file);
            event.target.value = "";
          }}
        />
      </label>
      {loading && (
        <p role="status" className="text-sm text-indigo-700">Reading your file...</p>
      )}
      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          <AlertCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
          {error}
        </div>
      )}
      {parsed && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5 shrink-0 text-emerald-700" aria-hidden="true" />
            <span className="min-w-0 break-all text-sm font-medium">{parsed.name}</span>
          </div>
          {parsed.format === "xlsx" && (
            <div className="space-y-1">
              <label htmlFor="sheet-select" className="text-sm font-medium">Worksheet</label>
              <select id="sheet-select" value={sheetIndex}
                onChange={(event) => selectSheet(parsed, Number(event.target.value))}
                className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-sm">
                {parsed.sheets.map((sheet, index) => (
                  <option key={index} value={index}>{sheet.name}</option>
                ))}
              </select>
            </div>
          )}
          {parsed.format !== "txt" && (
            <>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={hasHeader}
                  onChange={(event) => {
                    const checked = event.target.checked;
                    setHasHeader(checked);
                    if (columnIndex < 0) setColumnIndex(suggestIdentifierColumn(rows, checked));
                  }}
                />
                First row contains column headings
              </label>
              {!hasHeader && (
                <p className="text-xs text-slate-600">If your first row contains headings, enable the checkbox above.</p>
              )}
              {columnCount > 1 && (
                <>
                  <div className="space-y-1">
                    <label htmlFor="column-select" className="text-sm font-medium">Identifier column</label>
                    <select id="column-select" value={columnIndex}
                      onChange={(event) => setColumnIndex(Number(event.target.value))}
                      className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-sm">
                      <option value={-1} disabled>Select identifier column</option>
                      {Array.from({ length: columnCount }, (_, index) => (
                        <option key={index} value={index}>
                          Column {index + 1}
                          {hasHeader && rows[0]?.[index] ? ` — ${rows[0][index]}` : ""}
                          {index === suggestedColumn ? " (Suggested)" : ""}
                        </option>
                      ))}
                    </select>
                  </div>
                  {suggestedColumn >= 0 ? (
                    <div className="flex items-start gap-2 rounded-lg bg-emerald-50 p-3 text-xs text-emerald-800">
                      <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>Column {suggestedColumn + 1} is suggested. Confirm using the preview or select another column.</span>
                    </div>
                  ) : (
                    <div className="flex items-start gap-2 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
                      <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>We could not identify a unique identifier column. Please select it manually.</span>
                    </div>
                  )}
                </>
              )}
            </>
          )}
          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <p className="text-sm font-semibold">Import preview</p>
            {columnCount === 0 ? (
              <p className="mt-2 text-sm text-amber-800">The selected sheet is empty.</p>
            ) : columnIndex < 0 ? (
              <p className="mt-2 text-sm text-slate-600">Select an identifier column to preview its contents.</p>
            ) : (
              <>
                <p className="mt-1 text-xs text-slate-600">{extracted.count} entries found</p>
                {extracted.text && (
                  <div className="mt-3 space-y-1 font-mono text-xs">
                    {extracted.text.split("\n").filter((line) => line.trim()).slice(0, 5).map((line, index) => (
                      <p key={index} className="break-all">{line}</p>
                    ))}
                  </div>
                )}
                {extracted.count > 5 && (
                  <p className="mt-2 text-xs text-slate-600">+ {extracted.count - 5} more entries</p>
                )}
                {extracted.count === 0 && !extracted.error && (
                  <p className="mt-2 text-sm text-amber-800">The selected column is empty.</p>
                )}
                {extracted.error && (
                  <p role="alert" className="mt-2 text-sm text-red-700">{extracted.error}</p>
                )}
              </>
            )}
          </div>
          <button
            disabled={columnIndex < 0 || !extracted.count || !!extracted.error}
            onClick={() => onImport(extracted.text, parsed.name)}
            className="w-full rounded-lg bg-indigo-600 px-4 py-3 text-sm font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Import and Check {extracted.count} Identifiers
          </button>
          <p className="text-xs text-slate-600">Importing replaces the current identifier list. Files are processed locally in your browser.</p>
        </div>
      )}
    </div>
  );
}
