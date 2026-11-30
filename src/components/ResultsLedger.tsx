import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Copy,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { Fragment, useEffect, useState } from 'react';
import type { ParsedIdentifier } from '../lib/identifierParser';
import { ResultDetailsPanel } from './ResultDetailsPanel';
import { SegmentRibbon } from './SegmentRibbon';

interface ResultsLedgerProps {
  items: ParsedIdentifier[];
  onApplyFix: (lineNumber: number, fixedValue: string) => void;
  onResetFilters: () => void;
}

type PageSize = 50 | 100 | 250 | 'all';

function StatusBadge({ status }: { status: ParsedIdentifier['status'] }) {
  if (status === 'valid') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
        <CheckCircle2 className="h-3 w-3 text-emerald-600" />
        Valid
      </span>
    );
  }
  if (status === 'warning') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
        <AlertTriangle className="h-3 w-3 text-amber-600" />
        Valid · Note
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-800">
      <XCircle className="h-3 w-3 text-rose-600" />
      Invalid
    </span>
  );
}

function EntityBadge({ kind }: { kind: ParsedIdentifier['entityKind'] }) {
  if (kind === 'Company') {
    return (
      <span className="inline-flex items-center rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-800 ring-1 ring-blue-200/80">
        Company
      </span>
    );
  }
  if (kind === 'LLP') {
    return (
      <span className="inline-flex items-center rounded-md bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-teal-800 ring-1 ring-teal-200/80">
        LLP
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
      Unknown
    </span>
  );
}

export function ResultsLedger({ items, onApplyFix, onResetFilters }: ResultsLedgerProps) {
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());
  const [pageSize, setPageSize] = useState<PageSize>(50);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Reset to page 1 when filter result count shifts dramatically
  useEffect(() => {
    setCurrentPage(1);
  }, [items.length, pageSize]);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleCopyIdentifier = async (id: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // Ignore clipboard failures
    }
  };

  if (items.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center shadow-xs">
        <p className="text-sm font-semibold text-slate-800">
          No entries match your active filter or search.
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Try clearing the search query or switching back to All rows.
        </p>
        <button
          type="button"
          onClick={onResetFilters}
          className="mt-4 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
        >
          Reset Filters
        </button>
      </div>
    );
  }

  const effectiveSize = pageSize === 'all' ? items.length : pageSize;
  const totalPages = Math.max(1, Math.ceil(items.length / effectiveSize));
  const safePage = Math.min(currentPage, totalPages);
  const startIdx = (safePage - 1) * effectiveSize;
  const visibleItems = items.slice(startIdx, startIdx + effectiveSize);
  const showPagination = items.length > 50;

  return (
    <div className="space-y-3">
      {/* Top Pagination Strip when batch > 50 */}
      {showPagination && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs text-slate-600 shadow-2xs">
          <div>
            Showing{' '}
            <span className="font-mono font-semibold text-slate-900">
              {startIdx + 1}–{Math.min(startIdx + effectiveSize, items.length)}
            </span>{' '}
            of <span className="font-mono font-semibold text-slate-900">{items.length}</span>{' '}
            matching rows
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-1.5 text-slate-500">
              <span>Per page:</span>
              <select
                value={String(pageSize)}
                onChange={(e) => {
                  const v = e.target.value;
                  setPageSize(v === 'all' ? 'all' : (Number(v) as PageSize));
                }}
                className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 font-mono text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
              >
                <option value="50">50</option>
                <option value="100">100</option>
                <option value="250">250</option>
                <option value="all">All ({items.length})</option>
              </select>
            </label>

            {totalPages > 1 && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  aria-label="Previous page"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <span className="px-2 font-mono text-xs text-slate-700">
                  {safePage} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  aria-label="Next page"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Desktop Data Ledger Table */}
      <div className="hidden overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs md:block">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/90 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="w-12 py-3 pr-2 pl-4">Line</th>
                <th className="py-3 pr-3">Identifier</th>
                <th className="py-3 pr-3">Status</th>
                <th className="py-3 pr-3">Entity</th>
                <th className="py-3 pr-3">Listing</th>
                <th className="py-3 pr-3">State</th>
                <th className="py-3 pr-3">Year</th>
                <th className="py-3 pr-3">Company Type</th>
                <th className="w-10 py-3 pr-4 text-right">
                  <span className="sr-only">Inspect</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleItems.map((item) => {
                const isExpanded = expandedIds.has(item.id);
                const hasDiagnosticBanner = item.errors.length > 0 || item.warnings.length > 0;
                const rowTint = !item.isValid
                  ? 'bg-rose-50/30 hover:bg-rose-50/60'
                  : item.status === 'warning'
                    ? 'bg-amber-50/20 hover:bg-amber-50/50'
                    : 'hover:bg-slate-50/80';

                return (
                  <Fragment key={item.id}>
                    <tr
                      onClick={() => toggleExpand(item.id)}
                      className={`cursor-pointer transition-colors ${rowTint}`}
                    >
                      <td className="py-3 pr-2 pl-4 align-top font-mono text-[11px] text-slate-400">
                        {item.lineNumber}
                      </td>

                      <td className="py-3 pr-3 align-top">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-[13px] font-semibold tracking-tight text-[#0B1F3A]">
                            {item.normalized}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleCopyIdentifier(item.id, item.normalized);
                            }}
                            title="Copy identifier"
                            className="rounded p-1 text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700"
                          >
                            {copiedId === item.id ? (
                              <Check className="h-3 w-3 text-emerald-600" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                          </button>
                          {item.duplicateOfLine !== null && (
                            <span
                              className="rounded bg-slate-200/80 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700"
                              title={`Duplicate of line ${item.duplicateOfLine}`}
                            >
                              DUP #{item.duplicateOfLine}
                            </span>
                          )}
                        </div>
                        {item.nicDecoded && (
                          <div className="mt-0.5 max-w-[260px] truncate text-[11px] text-slate-500">
                            NIC {item.nicDecoded.code}: {item.nicDecoded.description}
                          </div>
                        )}
                      </td>

                      <td className="py-3 pr-3 align-top whitespace-nowrap">
                        <StatusBadge status={item.status} />
                      </td>

                      <td className="py-3 pr-3 align-top whitespace-nowrap">
                        <EntityBadge kind={item.entityKind} />
                      </td>

                      <td className="py-3 pr-3 align-top whitespace-nowrap">
                        {item.listingStatus === 'Listed' ? (
                          <span className="font-semibold text-blue-700">Listed</span>
                        ) : item.listingStatus === 'Unlisted' ? (
                          <span className="text-slate-600">Unlisted</span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>

                      <td className="py-3 pr-3 align-top">
                        {item.stateCode ? (
                          <div className="flex items-center gap-1.5">
                            <span className="font-medium text-slate-900">{item.stateName}</span>
                            <span className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[10px] text-slate-600">
                              {item.stateCode}
                            </span>
                          </div>
                        ) : (
                          <span className="text-slate-400">{item.stateName}</span>
                        )}
                      </td>

                      <td className="py-3 pr-3 align-top font-mono text-slate-800 whitespace-nowrap">
                        {item.yearDisplay}
                      </td>

                      <td className="py-3 pr-3 align-top">
                        <div className="font-medium text-slate-900">{item.companyTypeLabel}</div>
                        {item.companyTypeCode && item.companyTypeCode !== 'LLP' && (
                          <div className="font-mono text-[10px] text-slate-500">
                            Code: {item.companyTypeCode}
                          </div>
                        )}
                      </td>

                      <td className="py-3 pr-4 text-right align-top text-slate-400">
                        {isExpanded ? (
                          <ChevronUp className="ml-auto h-4 w-4 text-slate-700" />
                        ) : (
                          <ChevronDown className="ml-auto h-4 w-4" />
                        )}
                      </td>
                    </tr>

                    {/* Always-visible compact diagnostic strip for Errors & Warnings */}
                    {hasDiagnosticBanner && !isExpanded && (
                      <tr
                        onClick={() => toggleExpand(item.id)}
                        className={`cursor-pointer border-t-0 ${
                          !item.isValid ? 'bg-rose-50/50' : 'bg-amber-50/40'
                        }`}
                      >
                        <td />
                        <td colSpan={8} className="pt-0 pr-4 pb-3">
                          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-black/5 bg-white/80 px-3 py-1.5">
                            <div className="space-y-0.5 text-[11px]">
                              {item.errors.slice(0, 2).map((err, idx) => (
                                <div key={idx} className="text-rose-800">
                                  <span className="font-semibold">Error:</span> {err.message}{' '}
                                  {err.hint && (
                                    <span className="text-rose-600">({err.hint})</span>
                                  )}
                                </div>
                              ))}
                              {item.errors.length > 2 && (
                                <div className="font-medium text-rose-700">
                                  + {item.errors.length - 2} more issue
                                  {item.errors.length - 2 === 1 ? '' : 's'} — click row to inspect
                                </div>
                              )}
                              {item.errors.length === 0 &&
                                item.warnings.slice(0, 1).map((w, idx) => (
                                  <div key={idx} className="text-amber-900">
                                    <span className="font-semibold">Note:</span> {w.message}
                                  </div>
                                ))}
                            </div>

                            {item.suggestedFix && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onApplyFix(item.lineNumber, item.suggestedFix!);
                                }}
                                className="inline-flex shrink-0 items-center gap-1 rounded-md bg-rose-700 px-2 py-1 text-[11px] font-semibold text-white transition hover:bg-rose-800"
                              >
                                <Sparkles className="h-3 w-3" />
                                Fix → {item.suggestedFix}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    )}

                    {/* Expanded Full Details Row */}
                    {isExpanded && (
                      <tr className="bg-white">
                        <td colSpan={9} className="px-4 pt-1 pb-4">
                          <ResultDetailsPanel item={item} onApplyFix={onApplyFix} />
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Responsive Card Stack (< md) */}
      <div className="space-y-2.5 md:hidden">
        {visibleItems.map((item) => {
          const isExpanded = expandedIds.has(item.id);
          return (
            <article
              key={item.id}
              className={`rounded-xl border bg-white p-3.5 shadow-2xs ${
                !item.isValid
                  ? 'border-rose-200 bg-rose-50/20'
                  : item.status === 'warning'
                    ? 'border-amber-200 bg-amber-50/15'
                    : 'border-slate-200'
              }`}
            >
              {/* Card Header */}
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-mono text-[11px] text-slate-400">
                      #{item.lineNumber}
                    </span>
                    <EntityBadge kind={item.entityKind} />
                    {item.duplicateOfLine !== null && (
                      <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                        DUP #{item.duplicateOfLine}
                      </span>
                    )}
                  </div>
                  <div className="mt-1 font-mono text-sm font-bold break-all text-[#0B1F3A]">
                    {item.normalized}
                  </div>
                </div>
                <div className="shrink-0">
                  <StatusBadge status={item.status} />
                </div>
              </div>

              {/* Compact Decoded Key-Value Grid */}
              <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 border-t border-slate-100 pt-2.5 text-xs">
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Listing
                  </div>
                  <div className="mt-0.5 font-medium text-slate-900">
                    {item.listingStatus === 'Unknown' ? '—' : item.listingStatus}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Year
                  </div>
                  <div className="mt-0.5 font-mono font-medium text-slate-900">
                    {item.yearDisplay}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    State
                  </div>
                  <div className="mt-0.5 font-medium text-slate-900">
                    {item.stateCode ? `${item.stateName} (${item.stateCode})` : item.stateName}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Company Type
                  </div>
                  <div className="mt-0.5 font-medium text-slate-900">{item.companyTypeLabel}</div>
                </div>
              </div>

              {/* Inline Errors / Warnings on Mobile */}
              {!item.isValid && item.errors.length > 0 && (
                <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50/80 p-2.5 text-xs text-rose-900">
                  {item.segments.length > 0 && (
                    <div className="mb-2">
                      <SegmentRibbon segments={item.segments} compact />
                    </div>
                  )}
                  <ul className="space-y-1">
                    {item.errors.map((e, i) => (
                      <li key={i}>
                        <span className="font-semibold">Error:</span> {e.message}
                        {e.hint && <div className="text-[11px] text-rose-700">Tip: {e.hint}</div>}
                      </li>
                    ))}
                  </ul>
                  {item.suggestedFix && (
                    <button
                      type="button"
                      onClick={() => onApplyFix(item.lineNumber, item.suggestedFix!)}
                      className="mt-2 inline-flex items-center gap-1 rounded-md bg-rose-700 px-2.5 py-1 text-[11px] font-semibold text-white"
                    >
                      <Sparkles className="h-3 w-3" />
                      Fix → {item.suggestedFix}
                    </button>
                  )}
                </div>
              )}

              {item.isValid && item.warnings.length > 0 && (
                <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50/70 p-2.5 text-[11px] text-amber-900">
                  <span className="font-semibold">Note:</span> {item.warnings[0].message}
                </div>
              )}

              {/* Toggle Full Anatomy Details */}
              <button
                type="button"
                onClick={() => toggleExpand(item.id)}
                className="mt-2.5 flex w-full items-center justify-center gap-1 rounded-lg border border-slate-200/80 bg-slate-50 py-1.5 text-[11px] font-semibold text-slate-600 transition hover:bg-slate-100"
              >
                {isExpanded ? (
                  <>
                    <ChevronUp className="h-3.5 w-3.5" />
                    Hide full breakdown
                  </>
                ) : (
                  <>
                    <ChevronDown className="h-3.5 w-3.5" />
                    Inspect segment breakdown &amp; NIC
                  </>
                )}
              </button>

              {isExpanded && (
                <div className="mt-2.5">
                  <ResultDetailsPanel item={item} onApplyFix={onApplyFix} />
                </div>
              )}
            </article>
          );
        })}
      </div>

      {/* Bottom Pagination Bar for easy 500-line navigation */}
      {showPagination && totalPages > 1 && (
        <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs text-slate-600">
          <span>
            Page <span className="font-mono font-semibold text-slate-900">{safePage}</span> of{' '}
            <span className="font-mono font-semibold text-slate-900">{totalPages}</span>
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Previous
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
