import {
  ChevronDown,
  ChevronUp,
  Database,
  Eraser,
  FileSpreadsheet,
  ShieldCheck,
  Sparkles,
  Upload,
} from 'lucide-react';
import { useDeferredValue, useMemo, useRef, useState } from 'react';
import { BatchSummaryBar } from './components/BatchSummaryBar';
import type { FilterMode } from './components/BatchSummaryBar';
import { EmptyStateReference } from './components/EmptyStateReference';
import { ResultsLedger } from './components/ResultsLedger';
import {
  SAMPLE_MIX_LINES,
  generateStressBatch,
  parseBatchInput,
} from './lib/identifierParser';
import type { ParsedIdentifier } from './lib/identifierParser';

function extractTokensFromUploadedText(text: string, fileName: string): string {
  const lines = text.split(/\r?\n/);
  if (!fileName.toLowerCase().endsWith('.csv')) {
    return text;
  }
  // Extract first CSV cell per line, skipping a typical header row
  const extracted: string[] = [];
  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();
    if (!trimmed) continue;
    const firstCell = trimmed.split(',')[0].replace(/^["']|["']$/g, '').trim();
    if (i === 0 && /^(cin|llpin|corporate|identifier|id)$/i.test(firstCell)) {
      continue;
    }
    if (firstCell) {
      extracted.push(firstCell);
    }
  }
  return extracted.join('\n');
}

function matchesSearch(item: ParsedIdentifier, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;

  if (item.normalized.toLowerCase().includes(q)) return true;
  if (item.rawInput.toLowerCase().includes(q)) return true;
  if (item.stateName.toLowerCase().includes(q)) return true;
  if (item.stateCode?.toLowerCase().includes(q)) return true;
  if (item.yearDisplay.toLowerCase().includes(q)) return true;
  if (item.companyTypeLabel.toLowerCase().includes(q)) return true;
  if (item.companyTypeCode?.toLowerCase().includes(q)) return true;
  if (item.entityKind.toLowerCase().includes(q)) return true;
  if (item.listingStatus.toLowerCase().includes(q)) return true;
  if (item.nicDecoded?.description.toLowerCase().includes(q)) return true;
  if (item.errors.some((e) => e.message.toLowerCase().includes(q))) return true;
  if (item.warnings.some((w) => w.message.toLowerCase().includes(q))) return true;
  if (`line ${item.lineNumber}` === q || `#${item.lineNumber}` === q) return true;

  return false;
}

export function App() {
  const [rawInput, setRawInput] = useState<string>('');
  const [filterMode, setFilterMode] = useState<FilterMode>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [editorCollapsed, setEditorCollapsed] = useState<boolean>(false);
  const [isDraggingFile, setIsDraggingFile] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const deferredInput = useDeferredValue(rawInput);

  const parsedBatch = useMemo(() => {
    return parseBatchInput(deferredInput);
  }, [deferredInput]);

  const { items, summary } = parsedBatch;

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (filterMode === 'valid' && !item.isValid) return false;
      if (filterMode === 'invalid' && item.isValid) return false;
      if (filterMode === 'warning' && item.status !== 'warning') return false;
      if (filterMode === 'company' && item.entityKind !== 'Company') return false;
      if (filterMode === 'llp' && item.entityKind !== 'LLP') return false;
      if (filterMode === 'duplicate' && item.duplicateOfLine === null) return false;
      return matchesSearch(item, searchQuery);
    });
  }, [items, filterMode, searchQuery]);

  const fixableCount = useMemo(
    () => items.filter((item) => Boolean(item.suggestedFix)).length,
    [items],
  );

  const loadText = (nextText: string) => {
    setRawInput(nextText);
    setFilterMode('all');
    setSearchQuery('');
    setEditorCollapsed(false);
  };

  const handleSelectExample = (value: string) => {
    setRawInput((prev) => {
      const trimmed = prev.trim();
      return trimmed ? `${prev.replace(/\s+$/, '')}\n${value}` : value;
    });
    setFilterMode('all');
    textareaRef.current?.focus();
  };

  const handleApplyFix = (lineNumber: number, fixedValue: string) => {
    setRawInput((prev) => {
      const lines = prev.split(/\r?\n/);
      const idx = lineNumber - 1;
      if (idx >= 0 && idx < lines.length) {
        lines[idx] = fixedValue;
      }
      return lines.join('\n');
    });
  };

  const handleApplyAllFixes = () => {
    const fixByLine = new Map<number, string>();
    for (const item of items) {
      if (item.suggestedFix) {
        fixByLine.set(item.lineNumber, item.suggestedFix);
      }
    }
    if (fixByLine.size === 0) return;

    setRawInput((prev) => {
      const lines = prev.split(/\r?\n/);
      for (const [lineNo, fixed] of fixByLine.entries()) {
        if (lineNo - 1 >= 0 && lineNo - 1 < lines.length) {
          lines[lineNo - 1] = fixed;
        }
      }
      return lines.join('\n');
    });
  };

  const handleDeduplicate = () => {
    const seen = new Set<string>();
    const keptLines: string[] = [];
    for (const item of items) {
      if (!seen.has(item.normalized)) {
        seen.add(item.normalized);
        keptLines.push(item.rawInput.trim());
      }
    }
    setRawInput(keptLines.join('\n'));
    if (filterMode === 'duplicate') {
      setFilterMode('all');
    }
  };

  const handleFileRead = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      const cleaned = extractTokensFromUploadedText(content, file.name);
      loadText(cleaned);
    };
    reader.readAsText(file);
  };

  const hasContent = rawInput.trim().length > 0;
  const rawLineCount = rawInput ? rawInput.split(/\r?\n/).length : 0;

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F8FB] text-[#0F172A]">
      {/* Top Registry Header */}
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0B1F3A] shadow-xs">
              <svg viewBox="0 0 32 32" className="h-6 w-6" fill="none" aria-hidden="true">
                <path
                  d="M9 9.5C9 8.67157 9.67157 8 10.5 8H21.5C22.3284 8 23 8.67157 23 9.5V12.25H13.25V15H20.5V18.75H13.25V24H9V9.5Z"
                  fill="#FFFFFF"
                />
                <circle cx="21.5" cy="21.5" r="3.5" fill="#10B981" />
              </svg>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-bold tracking-tight text-[#0B1F3A]">
                  FileSure
                </span>
                <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-800 ring-1 ring-blue-200/70">
                  CIN &amp; LLPIN Checker
                </span>
              </div>
              <p className="hidden text-[11px] text-slate-500 sm:block">
                MCA Corporate Identity &amp; LLP Identification Decoder
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
              <span className="hidden sm:inline">Instant · Client-side ·</span> MCA21 Spec
            </span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-7xl flex-1 space-y-5 px-4 py-6 sm:px-6 lg:px-8">
        {/* Input Workspace Card */}
        <section
          aria-label="CIN and LLPIN batch input"
          className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs sm:p-6"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="text-xl font-bold tracking-tight text-[#0B1F3A] sm:text-2xl">
                Verify &amp; Decode CINs and LLPINs
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Paste a list of 21-character CINs or LLPINs (<code className="whitespace-nowrap rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-800">AAA-1234</code>), one per line.
              </p>
            </div>

            {/* Action Toolbar */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => loadText(SAMPLE_MIX_LINES)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
              >
                <Sparkles className="h-3.5 w-3.5 text-blue-700" />
                Sample batch
              </button>
              <button
                type="button"
                onClick={() => loadText(generateStressBatch(500))}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
              >
                <Database className="h-3.5 w-3.5 text-slate-600" />
                500-line test
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept=".txt,.csv,text/plain,text/csv"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFileRead(file);
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
              >
                <Upload className="h-3.5 w-3.5 text-slate-500" />
                <span className="hidden sm:inline">Upload .txt / .csv</span>
                <span className="sm:hidden">Upload</span>
              </button>

              {hasContent && (
                <>
                  <button
                    type="button"
                    onClick={() => setEditorCollapsed((v) => !v)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50 sm:hidden"
                  >
                    {editorCollapsed ? (
                      <>
                        <ChevronDown className="h-3.5 w-3.5" />
                        Edit
                      </>
                    ) : (
                      <>
                        <ChevronUp className="h-3.5 w-3.5" />
                        Hide
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => loadText('')}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50/70 px-2.5 py-1.5 text-xs font-medium text-rose-700 transition hover:bg-rose-100"
                  >
                    <Eraser className="h-3.5 w-3.5" />
                    Clear
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Textarea Dropzone */}
          {!editorCollapsed && (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDraggingFile(true);
              }}
              onDragLeave={() => setIsDraggingFile(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDraggingFile(false);
                const file = e.dataTransfer.files?.[0];
                if (file) handleFileRead(file);
              }}
              className={`relative mt-4 rounded-xl border transition ${
                isDraggingFile
                  ? 'border-blue-500 bg-blue-50/40 ring-2 ring-blue-200'
                  : 'border-slate-300/90 bg-slate-50/40 focus-within:border-blue-600 focus-within:bg-white focus-within:ring-3 focus-within:ring-blue-100'
              }`}
            >
              <textarea
                ref={textareaRef}
                value={rawInput}
                onChange={(e) => setRawInput(e.target.value)}
                rows={6}
                spellCheck={false}
                autoCapitalize="characters"
                autoCorrect="off"
                aria-label="Paste CINs and LLPINs, one per line"
                placeholder={
                  'L17110MH1973PLC019786\nAAA-1234\nU72900TG2020PTC146598\nU22100MP2017OPC043595'
                }
                className="block max-h-64 min-h-[132px] w-full resize-y rounded-xl bg-transparent px-4 py-3 font-mono text-[13px] leading-6 text-[#0B1F3A] placeholder:text-slate-400 focus:outline-none sm:text-sm"
              />

              {/* Subtle bottom metadata bar inside editor */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 bg-slate-50/70 px-3.5 py-2 text-[11px] text-slate-500 rounded-b-xl">
                <div className="flex items-center gap-2">
                  <FileSpreadsheet className="h-3.5 w-3.5 text-slate-400" />
                  <span>
                    {hasContent
                      ? `${rawLineCount.toLocaleString()} line${rawLineCount === 1 ? '' : 's'} in editor · ${summary.nonEmptyCount.toLocaleString()} parsed`
                      : 'Tip: Paste from Excel, MCA master data, or drop a .txt / .csv file'}
                  </span>
                </div>
                {hasContent && summary.invalidCount > 0 && filterMode !== 'invalid' && (
                  <button
                    type="button"
                    onClick={() => setFilterMode('invalid')}
                    className="font-semibold text-rose-700 hover:underline"
                  >
                    Jump to {summary.invalidCount} error{summary.invalidCount === 1 ? '' : 's'} →
                  </button>
                )}
              </div>
            </div>
          )}
        </section>

        {/* Empty State vs Active Results */}
        {summary.nonEmptyCount === 0 ? (
          <EmptyStateReference
            onSelectExample={handleSelectExample}
            onLoadSampleBatch={() => loadText(SAMPLE_MIX_LINES)}
            onLoadStressBatch={() => loadText(generateStressBatch(500))}
          />
        ) : (
          <section aria-label="Validation results" className="space-y-4">
            <BatchSummaryBar
              summary={summary}
              allItems={items}
              filteredItems={filteredItems}
              filterMode={filterMode}
              onFilterModeChange={setFilterMode}
              searchQuery={searchQuery}
              onSearchQueryChange={setSearchQuery}
              onDeduplicate={handleDeduplicate}
              onApplyAllFixes={handleApplyAllFixes}
              fixableCount={fixableCount}
            />

            <ResultsLedger
              items={filteredItems}
              onApplyFix={handleApplyFix}
              onResetFilters={() => {
                setFilterMode('all');
                setSearchQuery('');
              }}
            />
          </section>
        )}
      </main>

      {/* Authoritative Registry Footer */}
      <footer className="mt-auto border-t border-slate-200/80 bg-white py-4">
        <div className="mx-auto flex max-w-7xl flex-col gap-1.5 px-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>
            Validates MCA21 21-character CINs, LLPINs (<code className="whitespace-nowrap font-mono text-[11px] text-slate-700">AAA-1234</code>), 40 RoC state/UT codes, 12 company classifications, and NIC-2004/2008 divisions.
          </p>
          <p className="shrink-0 text-[11px] text-slate-400">
            Structural check only — verify active company master data on filesure.in / mca.gov.in
          </p>
        </div>
      </footer>
    </div>
  );
}

export default App;
