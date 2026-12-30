import { useMemo, useState } from "react";
import {
  Search,
  CheckCircle2,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  Copy,
  Download,
  Layers,
} from "lucide-react";
import type { BulkResult } from "../lib/validation";

type Props = {
  results: BulkResult[];
};

type Filter = "all" | "valid" | "invalid";

const PAGE_SIZE = 20;

type Feedback = { message: string; isError: boolean };

// Quote every field and protect spreadsheet users from formula injection.
function csvCell(value: unknown): string {
  let text = value == null ? "" : String(value);
  if (/^\s*[=+\-@]|^[\t\r\n]/.test(text)) {
    text = "'" + text;
  }
  return '"' + text.replace(/"/g, '""') + '"';
}

// Include all matching rows and all available decoded detail columns.
function buildResultsCsv(
  matching: BulkResult[],
  allResults: BulkResult[]
): string {
  const detailLabels = Array.from(
    new Set(allResults.flatMap(result => Object.keys(result.details ?? {})))
  );
  const header = [
    "Line", "Original identifier", "Normalized identifier",
    "Identifier type", "Format validity", ...detailLabels.map(label => "Detail: " + label),
    "Error reasons",
  ];
  const data = matching.map(result => {
    const details = new Map(Object.entries(result.details ?? {}));
    return [
      result.lineNumber,
      result.original,
      result.normalized,
      result.kind,
      result.isValid ? "Valid format" : "Invalid",
      ...detailLabels.map(label => details.get(label) ?? ""),
      result.errors.join(" | "),
    ];
  });
  return [header, ...data].map(row => row.map(csvCell).join(",")).join("\r\n");
}


// Highlight fields that failed validation.
function HighlightedIdentifier({ result }: { result: BulkResult }) {
  const value = result.normalized;
  const errors = result.errors.join(" ").toLowerCase();

  let ranges: [number, number][] = [];

  if (result.kind === "CIN" && value.length === 21) {
    if (errors.includes("position 1")) ranges.push([0, 1]);
    if (errors.includes("positions 2-6")) ranges.push([1, 6]);

    if (
      errors.includes("positions 7-8") ||
      errors.includes("state code")
    ) {
      ranges.push([6, 8]);
    }

    if (
      errors.includes("positions 9-12") ||
      errors.includes("incorporation year")
    ) {
      ranges.push([8, 12]);
    }

    if (
      errors.includes("positions 13-15") ||
      errors.includes("company type")
    ) {
      ranges.push([12, 15]);
    }

    if (errors.includes("positions 16-21")) {
      ranges.push([15, 21]);
    }
  }

  if (result.kind === "LLPIN") {
    const separator = value.indexOf("-");

    if (
      separator !== -1 &&
      value.indexOf("-", separator + 1) === -1
    ) {
      if (errors.includes("begin")) {
        ranges.push([0, separator]);
      }

      if (errors.includes("end")) {
        ranges.push([separator + 1, value.length]);
      }
    } else if (!value.includes("-")) {
      if (value.length === 7) {
        if (errors.includes("begin")) ranges.push([0, 3]);
        if (errors.includes("end")) ranges.push([3, 7]);
      } else if (value.length === 8) {
        ranges.push([3, 4]);

        if (errors.includes("begin")) ranges.push([0, 3]);
        if (errors.includes("end")) ranges.push([4, 8]);
      }
    }
  }

  return (
    <p className="break-all font-mono text-sm font-semibold leading-7">
      {value.split("").map((character, index) => {
        const invalid = ranges.some(
          ([start, end]) => index >= start && index < end
        );

        return (
          <span
            key={index}
            className={
              invalid
                ? "rounded-sm bg-red-100 text-red-700 underline"
                : ""
            }
          >
            {character}
          </span>
        );
      })}
    </p>
  );
}

// Details for a selected identifier
function IdentifierDetails({
  result,
  onCopy,
}: {
  result: BulkResult;
  onCopy: (identifier: string) => Promise<boolean>;
}) {
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "error">("idle");
  const [activeSegment, setActiveSegment] = useState(0);
  const segments = [
    { label: "Listing status", start: 0, end: 1, style: "bg-sky-100 text-sky-900" },
    { label: "Industry code", start: 1, end: 6, style: "bg-teal-100 text-teal-900" },
    { label: "State", start: 6, end: 8, style: "bg-amber-100 text-amber-900" },
    { label: "Incorporation year", start: 8, end: 12, style: "bg-violet-100 text-violet-900" },
    { label: "Company type", start: 12, end: 15, style: "bg-blue-100 text-blue-900" },
    { label: "Registration number", start: 15, end: 21, style: "bg-slate-200 text-slate-800" },
  ];
  return (
    <div className="space-y-4">

      <div className="flex items-center justify-between gap-2">
        <h3 className="font-semibold">
          Identifier details
        </h3>

        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ${
            result.isValid
              ? "bg-emerald-100 text-emerald-700"
              : "bg-red-100 text-red-700"
          }`}
        >
          {result.isValid ? "Valid format" : "Invalid"}
        </span>
      </div>

      <div className="rounded-lg bg-slate-50 p-3">
        <HighlightedIdentifier result={result} />

        <button
          type="button"
          onClick={async () => {
            const copied = await onCopy(result.normalized);
            setCopyStatus(copied ? "copied" : "error");
          }}
          className="mt-2 inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-indigo-600"
        >
          <Copy className="h-4 w-4 shrink-0" aria-hidden="true" />
          Copy identifier
        </button>
        {copyStatus !== "idle" && (
          <p role="status" className={`mt-2 text-xs ${copyStatus === "copied" ? "text-emerald-700" : "text-red-700"}`}>
            {copyStatus === "copied" ? "Identifier copied." : "Unable to copy. Please select the identifier manually."}
          </p>
        )}

        <p className="mt-1 text-xs text-slate-500">
          Line {result.lineNumber} · {result.kind}
        </p>

        {result.original !== result.normalized && (
          <p className="mt-2 break-all text-xs text-slate-500">
            Original: {result.original}
          </p>
        )}
      </div>

      {result.isValid && result.kind === "CIN" && (
        <div className="rounded-xl border border-slate-200 p-3">
          <h4 className="mb-2 text-xs font-semibold text-slate-600">CIN format breakdown</h4>
          <div className="flex flex-wrap gap-1.5">
            {segments.map((segment, index) => (
              <button
                type="button"
                key={segment.label}
                aria-pressed={index === activeSegment}
                aria-label={segment.label}
                onClick={() => setActiveSegment(index)}
                className={`rounded-md px-2 py-2 font-mono text-xs font-semibold ${segment.style} ${index === activeSegment ? "ring-2 ring-indigo-500 ring-offset-1" : ""}`}
              >
                {result.normalized.slice(segment.start, segment.end)}
              </button>
            ))}
          </div>
          <p className="mt-3 text-xs text-slate-600" role="status">
            {segments[activeSegment].label}: <strong className="text-slate-900">{result.details?.[segments[activeSegment].label] ?? result.normalized.slice(segments[activeSegment].start, segments[activeSegment].end)}</strong>
          </p>
        </div>
      )}

      {result.isValid ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {Object.entries(result.details ?? {}).map(
            ([label, value]) => (
              <div key={label} className="min-w-0 rounded-lg bg-slate-50 p-3">
                <p className="text-xs text-slate-600">
                  {label}
                </p>
                <p className="mt-1 break-words text-sm font-medium">
                  {value}
                </p>
              </div>
            )
          )}
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-sm font-semibold text-red-700">
            {result.errors.length} errors detected
          </p>

          {result.errors.map((error, index) => (
            <div
              key={index}
              className="flex items-start gap-2 rounded-lg bg-red-50 p-3"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />

              <p className="text-sm text-red-700">
                {error}
              </p>
            </div>
          ))}
        </div>
      )}

    </div>
  );
}

export default function ResultsDashboard({ results }: Props) {
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("original");
  const [page, setPage] = useState(1);
  const [selectedLine, setSelectedLine] =
    useState<number | null>(null);

  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [exporting, setExporting] = useState(false);
  const [exportFormat, setExportFormat] = useState<"xlsx" | "csv">("xlsx");

  const total = results.length;
  const valid = results.filter((r) => r.isValid).length;
  const invalid = total - valid;

  // Search and filter the complete dataset.
  const filteredResults = useMemo(() => {
    const query = search.trim().toUpperCase();

    const items = results.filter((result) => {
      const matchesFilter =
        filter === "all" ||
        (filter === "valid" && result.isValid) ||
        (filter === "invalid" && !result.isValid);

      const matchesSearch =
        result.original.toUpperCase().includes(query) ||
        result.normalized.includes(query) ||
        result.kind.includes(query);

      return matchesFilter && matchesSearch;
    });

    if (sort === "identifier") {
      items.sort((a, b) =>
        a.normalized.localeCompare(b.normalized)
      );
    } else if (sort === "invalid-first") {
      items.sort(
        (a, b) => Number(a.isValid) - Number(b.isValid)
      );
    } else if (sort === "valid-first") {
      items.sort(
        (a, b) => Number(b.isValid) - Number(a.isValid)
      );
    } else if (sort === "type") {
      items.sort((a, b) => a.kind.localeCompare(b.kind));
    }

    return items;
  }, [results, filter, search, sort]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredResults.length / PAGE_SIZE)
  );

  const currentPage = Math.min(page, totalPages);

  const visibleResults = filteredResults.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const selectedResult =
    visibleResults.find(
      (result) => result.lineNumber === selectedLine
    ) ?? visibleResults[0];

  async function copyText(text: string, message: string) {
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error("Clipboard unavailable");
      }
      await navigator.clipboard.writeText(text);
      setFeedback({ message, isError: false });
      return true;
    } catch {
      setFeedback({
        message: "Could not access the clipboard. You can still download the results.",
        isError: true,
      });
      return false;
    }
  }

  function copyIdentifier(identifier: string) {
    return copyText(identifier, "Identifier copied.");
  }

  function copyResults() {
    if (!filteredResults.length) return;
    void copyText(
      buildResultsCsv(filteredResults, results),
      `Copied ${filteredResults.length} matching results (CSV format).`
    );
  }

  async function downloadResults() {
    if (!filteredResults.length || exporting) return;
    setExporting(true);
    setFeedback(null);

    try {
      if (exportFormat === "csv") {
        const csv = buildResultsCsv(filteredResults, results);
        const blob = new Blob(["\uFEFF", csv], {
          type: "text/csv;charset=utf-8;",
        });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");

        try {
          link.href = url;
          link.download = "filesure-validation-results.csv";
          document.body.appendChild(link);
          link.click();
        } finally {
          link.remove();
          window.setTimeout(() => URL.revokeObjectURL(url), 1000);
        }

        setFeedback({
          message: `CSV download started for ${filteredResults.length} matching results.`,
          isError: false,
        });
        return;
      }

      // Load the workbook writer only when Excel export is requested.
      const { default: writeExcelFile } = await import(
        "write-excel-file/browser"
      );

      const detailLabels = [
        "Entity",
        "Listing status",
        "State",
        "Incorporation year",
        "Company type",
        "Industry code",
        "Registration number",
      ];

      const headers = [
        "Line",
        "Original identifier",
        "Normalized identifier",
        "Identifier type",
        "Format validity",
        ...detailLabels,
        "Error reasons",
      ];

      const sheetData = [
        headers.map(value => ({
          value,
          type: String,
          fontWeight: "bold" as const,
          backgroundColor: "#183B59",
          textColor: "#FFFFFF",
        })),
        ...filteredResults.map(result => {
          const details = result.details ?? {};
          // Store identifiers and decoded values as text, preserving leading
          // zeros and preventing user-supplied text from becoming formulas.
          const values = [
            result.original,
            result.normalized,
            result.kind,
            result.isValid ? "Valid format" : "Invalid",
            ...detailLabels.map(label => details[label] ?? ""),
            result.errors.join(" | "),
          ];
          return [
            { value: result.lineNumber, type: Number },
            ...values.map(value => ({ value, type: String, format: "@" })),
          ];
        }),
      ];

      await writeExcelFile(sheetData, {
        sheet: "Validation results",
        stickyRowsCount: 1,
        columns: [10, 30, 30, 18, 18, 35, 20, 22, 23, 32, 18, 23, 65]
          .map(width => ({ width })),
      }).toFile("filesure-validation-results.xlsx");

      setFeedback({
        message: `Excel download started for ${filteredResults.length} matching results.`,
        isError: false,
      });
    } catch {
      setFeedback({
        message: "Could not prepare the selected file. Please try again.",
        isError: true,
      });
    } finally {
      setExporting(false);
    }
  }

  function resetNavigation() {
    setFeedback(null);
    setPage(1);
    setSelectedLine(null);
  }

  function changeFilter(value: Filter) {
    setFilter(value);
    resetNavigation();
  }

  const summary: {
    label: string;
    value: number;
    filter: Filter;
    color: string;
  }[] = [
    {
      label: "Checked",
      value: total,
      filter: "all",
      color: "text-slate-900",
    },
    {
      label: "Valid",
      value: valid,
      filter: "valid",
      color: "text-emerald-700",
    },
    {
      label: "Invalid",
      value: invalid,
      filter: "invalid",
      color: "text-red-700",
    },
  ];

  return (
    <section className="space-y-5">

      {/* Interactive summary */}
      <div className="grid grid-cols-3 gap-3">
        {summary.map((item) => (
          <button
            key={item.filter}
            aria-pressed={filter === item.filter}
            onClick={() => changeFilter(item.filter)}
            className={`rounded-xl border bg-white p-3 text-left shadow-sm transition sm:p-5 ${
              filter === item.filter
                ? "border-indigo-500 ring-2 ring-indigo-100"
                : "border-slate-200 hover:border-indigo-300"
            }`}
          >
            <div className="mb-2 flex items-center gap-1.5">
              {item.filter === "all" ? (
                <Layers className="h-4 w-4 shrink-0 text-indigo-600" aria-hidden="true" />
              ) : item.filter === "valid" ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
              )}
              <p className="text-xs text-slate-600 sm:text-sm">{item.label}</p>
            </div>

            <p className={`mt-1 text-2xl font-bold sm:text-3xl ${item.color}`}>
              {item.value}
            </p>
          </button>
        ))}
      </div>

      {/* Search, filter and sorting controls */}
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex flex-col gap-3 sm:flex-row">

          <div className="relative flex-1">
            <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />

            <input
              aria-label="Search identifiers"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                resetNavigation();
              }}
              placeholder="Search identifiers..."
              className="w-full rounded-lg border border-slate-300 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-indigo-600"
            />
          </div>

          <select
            aria-label="Filter results"
            value={filter}
            onChange={(event) =>
              changeFilter(event.target.value as Filter)
            }
            className="rounded-lg border border-slate-300 bg-white p-2.5 text-sm"
          >
            <option value="all">All results</option>
            <option value="valid">Valid only</option>
            <option value="invalid">Invalid only</option>
          </select>

          <select
            aria-label="Sort results"
            value={sort}
            onChange={(event) => {
              setSort(event.target.value);
              resetNavigation();
            }}
            className="rounded-lg border border-slate-300 bg-white p-2.5 text-sm"
          >
            <option value="original">Original order</option>
            <option value="identifier">Identifier A–Z</option>
            <option value="invalid-first">Invalid first</option>
            <option value="valid-first">Valid first</option>
            <option value="type">Identifier type</option>
          </select>

        </div>
      </div>

      {/* Export all matches, not just the current page. */}
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold">Export results</h2>
            <p className="mt-1 text-xs text-slate-500">
              {filteredResults.length} matching results across all pages
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={!filteredResults.length}
              onClick={copyResults}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-indigo-600"
            >
              <Copy className="h-4 w-4 shrink-0" aria-hidden="true" />
              Copy results
            </button>
            <select
              aria-label="Download file format"
              value={exportFormat}
              disabled={exporting}
              onChange={(event) => {
                setExportFormat(event.target.value === "csv" ? "csv" : "xlsx");
                setFeedback(null);
              }}
              className="max-w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm focus-visible:outline-2 focus-visible:outline-indigo-600 disabled:opacity-50"
            >
              <option value="xlsx">Excel (.xlsx)</option>
              <option value="csv">CSV (.csv)</option>
            </select>
            <button
              type="button"
              disabled={!filteredResults.length || exporting}
              onClick={downloadResults}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-3 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-indigo-600"
            >
              <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
              {exporting
                ? "Preparing download..."
                : exportFormat === "xlsx"
                  ? "Download Excel"
                  : "Download CSV"}
            </button>
          </div>
        </div>
        {feedback && (
          <p
            role={feedback.isError ? "alert" : "status"}
            className={`mt-3 rounded-lg p-3 text-sm ${feedback.isError ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-700"}`}
          >
            {feedback.message}
          </p>
        )}
      </div>

      {/* Desktop: side by side. Mobile: expandable rows. */}
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">

        {/* Identifier list */}
        <div className="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white">

          <div className="flex items-center justify-between border-b border-slate-200 p-4">
            <h2 className="font-semibold">Identifiers</h2>

            <span className="text-xs text-slate-500">
              {filteredResults.length} results
            </span>
          </div>

          {visibleResults.length === 0 && (
            <p className="p-8 text-center text-sm text-slate-500">
              No matching identifiers.
            </p>
          )}

          {visibleResults.map((result) => {
            const expanded =
              selectedLine === result.lineNumber;

            const active =
              selectedResult?.lineNumber === result.lineNumber;

            return (
              <div
                key={result.lineNumber}
                className="border-b border-slate-100 last:border-b-0"
              >
                <button
                  onClick={() =>
                    setSelectedLine(
                      expanded ? null : result.lineNumber
                    )
                  }
                  className={`flex w-full items-center gap-3 p-4 text-left hover:bg-slate-50 ${
                    active ? "lg:bg-indigo-50 lg:shadow-[inset_3px_0_#537c8d]" : ""
                  } ${expanded ? "bg-indigo-50 result-selected" : ""}`}
                >
                  {result.isValid ? (
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                  ) : (
                    <AlertCircle className="h-5 w-5 shrink-0 text-red-600" />
                  )}

                  <div className="min-w-0 flex-1">
                    <p className="break-all font-mono text-sm font-medium">
                      {result.normalized}
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      Line {result.lineNumber} · {result.kind} ·{" "}
                      {result.isValid ? "Valid format" : "Invalid"}
                    </p>
                  </div>

                  <ChevronRight className="hidden h-4 w-4 text-slate-400 lg:block" />

                  {expanded ? (
                    <ChevronUp className="h-4 w-4 shrink-0 lg:hidden" />
                  ) : (
                    <ChevronDown className="h-4 w-4 shrink-0 lg:hidden" />
                  )}
                </button>

                {/* Mobile details */}
                {expanded && (
                  <div className="border-t border-slate-100 p-4 lg:hidden">
                    <IdentifierDetails key={result.lineNumber} result={result} onCopy={copyIdentifier} />
                  </div>
                )}
              </div>
            );
          })}

          {/* Pagination */}
          {filteredResults.length > 0 && (
            <div className="flex items-center justify-between gap-2 border-t border-slate-200 p-4">

              <button
                onClick={() => {
                  setPage(currentPage - 1);
                  setSelectedLine(null);
                }}
                disabled={currentPage === 1}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs disabled:opacity-40"
              >
                Previous
              </button>

              <span className="text-xs text-slate-500">
                Page {currentPage} of {totalPages}
              </span>

              <button
                onClick={() => {
                  setPage(currentPage + 1);
                  setSelectedLine(null);
                }}
                disabled={currentPage === totalPages}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs disabled:opacity-40"
              >
                Next
              </button>

            </div>
          )}

        </div>

        {/* Desktop details panel */}
        <aside className="hidden min-w-0 rounded-xl border border-slate-200 bg-white p-5 lg:sticky lg:top-4 lg:block">
          {selectedResult ? (
            <IdentifierDetails key={selectedResult.lineNumber} result={selectedResult} onCopy={copyIdentifier} />
          ) : (
            <p className="text-sm text-slate-500">
              No identifier selected.
            </p>
          )}
        </aside>

      </div>

      <p className="text-xs text-slate-500">
        Format validation only. Registration is not verified
        against MCA records.
      </p>

    </section>
  );
}
