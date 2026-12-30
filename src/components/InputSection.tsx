
import { useEffect, useMemo, useState } from "react";
import { ShieldCheck, Upload, ClipboardPaste } from "lucide-react";
import { validateBulk } from "../lib/validation";
import FileUpload from "./FileUpload";
import ResultsDashboard from "./ResultsDashboard";

const SAMPLE = [
  "L17110MH1973PLC019786",
  "AAA-1234",
  "ABC1234",
  "AAA-12B4",
  "U12345ZZ2020PTC123456",
].join("\n");

export default function InputSection() {
  const [input, setInput] = useState("");
  const [checkedInput, setCheckedInput] =
    useState<string | null>(null);

  const [mode, setMode] = useState<"paste" | "upload">("paste");
  const [importedFile, setImportedFile] = useState("");
  const [uploadKey, setUploadKey] = useState(0);

  // Automatic validation after a typing pause.
  useEffect(() => {
    if (!input.trim() || checkedInput === input) {
      return;
    }

    const timer = window.setTimeout(() => {
      setCheckedInput(input);
    }, 250);

    return () => window.clearTimeout(timer);
  }, [input, checkedInput]);

  const results = useMemo(() => {
    if (
      checkedInput === null ||
      checkedInput !== input ||
      !checkedInput.trim()
    ) {
      return [];
    }

    return validateBulk(checkedInput);
  }, [input, checkedInput]);

  const inputCount = input
    .split(/\r?\n/)
    .filter((line) => line.trim() !== "").length;

  function handleClear() {
    setInput("");
    setCheckedInput(null);
    setImportedFile("");
    setUploadKey((key) => key + 1);
    setMode("paste");
  }

  function handleSample() {
    setInput(SAMPLE);
    setCheckedInput(SAMPLE);
    setImportedFile("");
    setMode("paste");
  }

  function handleImport(text: string, fileName: string) {
    setInput(text);
    setCheckedInput(text);
    setImportedFile(fileName);
    setMode("paste");
  }

  return (
    <div className="space-y-6">

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">

        <div className="mb-4 flex items-center gap-2">
          <ShieldCheck className="text-indigo-600" />

          <h2 className="text-xl font-semibold">
            Enter identifiers
          </h2>
        </div>

        {/* Choose input method */}
        <div className="mb-5 grid grid-cols-2 gap-2 rounded-lg bg-slate-100 p-1">

          <button
            aria-pressed={mode === "paste"}
            onClick={() => setMode("paste")}
            className={`flex items-center justify-center gap-2 rounded-md p-3 text-sm font-medium ${
              mode === "paste"
                ? "bg-white text-indigo-700 shadow-sm"
                : "text-slate-600"
            }`}
          >
            <ClipboardPaste className="h-4 w-4 shrink-0" />
            Paste
          </button>

          <button
            aria-pressed={mode === "upload"}
            onClick={() => setMode("upload")}
            className={`flex items-center justify-center gap-2 rounded-md p-3 text-sm font-medium ${
              mode === "upload"
                ? "bg-white text-indigo-700 shadow-sm"
                : "text-slate-600"
            }`}
          >
            <Upload className="h-4 w-4 shrink-0" />
            Upload File
          </button>

        </div>

        {mode === "upload" ? (
          <FileUpload
            key={uploadKey}
            onImport={handleImport}
          />
        ) : (
          <>
            {importedFile && (
              <div
                role="status"
                className="mb-3 break-all rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700"
              >
                Imported from: {importedFile}
              </div>
            )}

            <label
              htmlFor="identifiers"
              className="mb-3 block text-sm text-slate-500"
            >
              Enter one CIN or LLPIN per line.
            </label>

            <textarea
              id="identifiers"
              value={input}
              onChange={(event) => {
                const value = event.target.value;

                setInput(value);
                setImportedFile("");

                const nativeEvent =
                  event.nativeEvent as InputEvent;

                if (
                  nativeEvent.inputType === "insertFromPaste"
                ) {
                  setCheckedInput(value);
                } else {
                  setCheckedInput(null);
                }
              }}
              placeholder={"L17110MH1973PLC019786\nAAA-1234"}
              rows={6}
              spellCheck={false}
              className="w-full resize-y rounded-xl border border-slate-300 p-4 font-mono text-sm outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100"
            />

            <p className="mt-2 text-sm text-slate-500">
              {inputCount} identifiers entered
            </p>
          </>
        )}

        <div className="mt-4 flex flex-wrap gap-3">

          <button
            onClick={() => setCheckedInput(input)}
            disabled={!input.trim() || mode === "upload"}
            className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Check Identifiers
          </button>

          <button
            onClick={handleSample}
            className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm hover:bg-slate-50"
          >
            Try Sample
          </button>

          <button
            onClick={handleClear}
            disabled={!input && mode !== "upload"}
            className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm hover:bg-slate-50 disabled:opacity-50"
          >
            Clear All
          </button>

        </div>

        <p role="status" className="mt-4 text-sm text-slate-500">
          {mode === "upload"
            ? "Select a file and import its identifiers."
            : !input.trim()
              ? "Enter identifiers to begin."
              : checkedInput !== input
                ? "Checking identifiers..."
                : `${results.length} identifiers checked.`}
        </p>

      </section>

      <ResultsDashboard results={results} />

  

    </div>
  );
}
