import { ShieldCheck } from "lucide-react";
import InputSection from "./components/InputSection";

export default function App() {
  return (
    <main className="filesure-page min-h-screen px-4 py-7 text-slate-900 sm:px-6 sm:py-10">
      <div className="registry-watermarks" aria-hidden="true">
        <span className="registry-document registry-document-left" />
        <span className="registry-document registry-document-right" />
        <span className="registry-document registry-document-lower" />
      </div>
      <div className="relative mx-auto max-w-6xl">
        <header className="mb-7 flex items-center gap-4 sm:mb-9">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-indigo-700 text-white shadow-sm sm:h-14 sm:w-14">
            <ShieldCheck className="h-7 w-7" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="mb-1 text-xs font-semibold text-indigo-700">FileSure</p>
            <h1 className="text-2xl font-bold tracking-tight text-indigo-900 sm:text-4xl">
              CIN &amp; LLPIN Validator
            </h1>
            <p className="mt-2 text-sm text-slate-600 sm:text-base">
              Validate Indian company and LLP identifier formats.
            </p>
          </div>
        </header>
        <InputSection />
      </div>
    </main>
  );
}
