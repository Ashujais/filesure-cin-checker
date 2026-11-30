import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Search,
  Sparkles,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';
import type { BatchSummary, ParsedIdentifier } from '../lib/identifierParser';
import { exportResultsToCsv } from '../lib/identifierParser';

export type FilterMode =
  | 'all'
  | 'valid'
  | 'invalid'
  | 'warning'
  | 'company'
  | 'llp'
  | 'duplicate';

interface BatchSummaryBarProps {
  summary: BatchSummary;
  allItems: ParsedIdentifier[];
  filteredItems: ParsedIdentifier[];
  filterMode: FilterMode;
  onFilterModeChange: (mode: FilterMode) => void;
  searchQuery: string;
  onSearchQueryChange: (q: string) => void;
  onDeduplicate: () => void;
  onApplyAllFixes: () => void;
  fixableCount: number;
}

export function BatchSummaryBar({
  summary,
  allItems,
  filteredItems,
  filterMode,
  onFilterModeChange,
  searchQuery,
  onSearchQueryChange,
  onDeduplicate,
  onApplyAllFixes,
  fixableCount,
}: BatchSummaryBarProps) {
  const [copiedKey, setCopiedKey] = useState<'valid' | 'errors' | null>(null);

  const handleCopy = async (kind: 'valid' | 'errors') => {
    const lines = allItems
      .filter((item) => (kind === 'valid' ? item.isValid : !item.isValid))
      .map((item) =>
        kind === 'valid'
          ? item.normalized
          : `${item.rawInput.trim()} — ${item.errors.map((e) => e.message).join('; ')}`,
      )
      .join('\n');

    if (!lines) return;
    try {
      await navigator.clipboard.writeText(lines);
      setCopiedKey(kind);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // Clipboard API unavailable in restricted contexts
    }
  };

  const handleExportCsv = () => {
    const target = filteredItems.length > 0 ? filteredItems : allItems;
    const csv = exportResultsToCsv(target);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `filesure-cin-check-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const filterTabs: Array<{
    key: FilterMode;
    label: string;
    count: number;
    tone: string;
    activeTone: string;
    show?: boolean;
  }> = [
    {
      key: 'all',
      label: 'All',
      count: summary.nonEmptyCount,
      tone: 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50',
      activeTone: 'border-[#0B1F3A] bg-[#0B1F3A] text-white',
    },
    {
      key: 'valid',
      label: 'Valid',
      count: summary.validCount,
      tone: 'border-emerald-200 bg-emerald-50/70 text-emerald-800 hover:bg-emerald-100/70',
      activeTone: 'border-emerald-700 bg-emerald-700 text-white',
    },
    {
      key: 'invalid',
      label: 'Invalid',
      count: summary.invalidCount,
      tone:
        summary.invalidCount > 0
          ? 'border-rose-200 bg-rose-50/80 text-rose-800 hover:bg-rose-100/80'
          : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50',
      activeTone: 'border-rose-700 bg-rose-700 text-white',
    },
    {
      key: 'warning',
      label: 'Notes',
      count: summary.warningCount,
      tone: 'border-amber-200 bg-amber-50/80 text-amber-900 hover:bg-amber-100/70',
      activeTone: 'border-amber-600 bg-amber-600 text-white',
      show: summary.warningCount > 0,
    },
    {
      key: 'company',
      label: 'Companies',
      count: summary.companyCount,
      tone: 'border-blue-200/80 bg-blue-50/50 text-blue-900 hover:bg-blue-50',
      activeTone: 'border-blue-700 bg-blue-700 text-white',
    },
    {
      key: 'llp',
      label: 'LLPs',
      count: summary.llpCount,
      tone: 'border-teal-200/80 bg-teal-50/50 text-teal-900 hover:bg-teal-50',
      activeTone: 'border-teal-700 bg-teal-700 text-white',
    },
    {
      key: 'duplicate',
      label: 'Duplicates',
      count: summary.duplicateCount,
      tone: 'border-slate-300 bg-slate-100 text-slate-800 hover:bg-slate-200/70',
      activeTone: 'border-slate-800 bg-slate-800 text-white',
      show: summary.duplicateCount > 0,
    },
  ];

  return (
    <div className="space-y-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs sm:p-5">
      {/* Top Status Header + Quick KPI Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#0B1F3A]">
            {summary.invalidCount === 0 ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            ) : (
              <XCircle className="h-4 w-4 text-rose-600" />
            )}
            {summary.nonEmptyCount.toLocaleString()} identifier
            {summary.nonEmptyCount === 1 ? '' : 's'} checked
          </span>
          <span className="text-slate-300">·</span>
          <span>
            {summary.listedCount} listed, {summary.unlistedCount} unlisted
          </span>
          {summary.blankLinesSkipped > 0 && (
            <>
              <span className="text-slate-300">·</span>
              <span className="text-slate-500">
                {summary.blankLinesSkipped} blank line
                {summary.blankLinesSkipped === 1 ? '' : 's'} skipped
              </span>
            </>
          )}
          <span className="hidden text-slate-300 sm:inline">·</span>
          <span className="hidden rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-500 sm:inline">
            {summary.parseDurationMs} ms
          </span>
        </div>

        {/* Batch Action Buttons */}
        <div className="flex flex-wrap items-center gap-1.5">
          {fixableCount > 0 && (
            <button
              type="button"
              onClick={onApplyAllFixes}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-900 ring-1 ring-amber-300/80 transition hover:bg-amber-100"
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-700" />
              Auto-fix {fixableCount} format{fixableCount === 1 ? '' : 's'}
            </button>
          )}
          {summary.duplicateCount > 0 && (
            <button
              type="button"
              onClick={onDeduplicate}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
            >
              <Trash2 className="h-3.5 w-3.5 text-slate-500" />
              Deduplicate ({summary.duplicateCount})
            </button>
          )}
          {summary.validCount > 0 && (
            <button
              type="button"
              onClick={() => handleCopy('valid')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
            >
              {copiedKey === 'valid' ? (
                <Check className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <Copy className="h-3.5 w-3.5 text-slate-500" />
              )}
              {copiedKey === 'valid' ? 'Copied Valid' : 'Copy Valid'}
            </button>
          )}
          {summary.invalidCount > 0 && (
            <button
              type="button"
              onClick={() => handleCopy('errors')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50/70 px-2.5 py-1.5 text-xs font-medium text-rose-800 transition hover:bg-rose-100/70"
            >
              {copiedKey === 'errors' ? (
                <Check className="h-3.5 w-3.5 text-rose-700" />
              ) : (
                <AlertTriangle className="h-3.5 w-3.5 text-rose-600" />
              )}
              {copiedKey === 'errors' ? 'Copied Errors' : 'Copy Errors'}
            </button>
          )}
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B1F3A] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#14345E]"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Interactive Filter Pills + Search */}
      <div className="flex flex-col gap-3 border-t border-slate-100 pt-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filter parsed results">
          {filterTabs
            .filter((t) => t.show !== false)
            .map((tab) => {
              const isActive = filterMode === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => onFilterModeChange(tab.key)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                    isActive ? tab.activeTone : tab.tone
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`rounded-md px-1.5 py-0.2 font-mono text-[11px] ${
                      isActive ? 'bg-white/20 text-white' : 'bg-black/5'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
        </div>

        {/* Search Input */}
        <div className="relative w-full lg:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchQueryChange(e.target.value)}
            placeholder="Filter by CIN, state, year, type, error..."
            aria-label="Filter parsed results"
            className="w-full rounded-lg border border-slate-200 bg-slate-50/70 py-1.5 pr-8 pl-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100 focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchQueryChange('')}
              aria-label="Clear search"
              className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Distribution Chips for Larger Batches (>= 5 lines) */}
      {summary.nonEmptyCount >= 5 && (summary.topStates.length > 0 || summary.topTypes.length > 0) && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-slate-100 pt-2.5 text-[11px] text-slate-500">
          {summary.topStates.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-semibold uppercase tracking-wider text-slate-400">
                Top States:
              </span>
              {summary.topStates.map((st) => (
                <button
                  key={st.code}
                  type="button"
                  onClick={() => onSearchQueryChange(searchQuery === st.code ? '' : st.code)}
                  className={`rounded-md border px-1.5 py-0.5 font-medium transition ${
                    searchQuery.toUpperCase() === st.code
                      ? 'border-blue-400 bg-blue-50 text-blue-900'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                  title={`Filter by ${st.name}`}
                >
                  {st.code} <span className="font-mono text-slate-500">{st.count}</span>
                </button>
              ))}
            </div>
          )}

          {summary.topTypes.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-semibold uppercase tracking-wider text-slate-400">Types:</span>
              {summary.topTypes.map((tp) => (
                <button
                  key={tp.code}
                  type="button"
                  onClick={() => onSearchQueryChange(searchQuery === tp.code ? '' : tp.code)}
                  className={`rounded-md border px-1.5 py-0.5 font-medium transition ${
                    searchQuery.toUpperCase() === tp.code
                      ? 'border-blue-400 bg-blue-50 text-blue-900'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                  title={`Filter by ${tp.label}`}
                >
                  {tp.code} <span className="font-mono text-slate-500">{tp.count}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
