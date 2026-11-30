import { AlertTriangle, CheckCircle2, Info, Sparkles, XCircle } from 'lucide-react';
import type { ParsedIdentifier } from '../lib/identifierParser';
import { SegmentRibbon } from './SegmentRibbon';

interface ResultDetailsPanelProps {
  item: ParsedIdentifier;
  onApplyFix?: (lineNumber: number, fixedValue: string) => void;
}

export function ResultDetailsPanel({ item, onApplyFix }: ResultDetailsPanelProps) {
  return (
    <div className="space-y-3.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 sm:p-4">
      {item.segments.length > 0 && (
        <div>
          <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Structural Breakdown
          </div>
          <SegmentRibbon segments={item.segments} />
        </div>
      )}

      {/* Errors */}
      {item.errors.length > 0 && (
        <div className="rounded-lg border border-rose-200 bg-rose-50/80 p-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-rose-900">
            <XCircle className="h-4 w-4 shrink-0 text-rose-600" />
            <span>
              {item.errors.length === 1
                ? 'Validation Error'
                : `${item.errors.length} Validation Errors Found`}
            </span>
          </div>
          <ul className="mt-2 space-y-2">
            {item.errors.map((err, idx) => (
              <li key={idx} className="text-xs leading-relaxed text-rose-900">
                <div className="font-medium">{err.message}</div>
                {err.hint && (
                  <div className="mt-0.5 text-[11px] text-rose-700">Tip: {err.hint}</div>
                )}
              </li>
            ))}
          </ul>

          {item.suggestedFix && onApplyFix && (
            <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-rose-200/80 pt-2.5">
              <span className="text-[11px] font-medium text-rose-800">Suggested format:</span>
              <code className="rounded bg-white px-2 py-0.5 font-mono text-xs font-semibold text-slate-900 ring-1 ring-rose-200">
                {item.suggestedFix}
              </code>
              <button
                type="button"
                onClick={() => onApplyFix(item.lineNumber, item.suggestedFix!)}
                className="inline-flex items-center gap-1 rounded-md bg-rose-700 px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-rose-800"
              >
                <Sparkles className="h-3 w-3" />
                Apply Fix on Line {item.lineNumber}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Warnings / Compliance notes */}
      {item.warnings.length > 0 && (
        <div className="rounded-lg border border-amber-200 bg-amber-50/80 p-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-900">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
            <span>Registry &amp; Compliance Notes</span>
          </div>
          <ul className="mt-1.5 space-y-1.5">
            {item.warnings.map((w, idx) => (
              <li key={idx} className="text-xs leading-relaxed text-amber-900">
                <div className="font-medium">{w.message}</div>
                {w.hint && <div className="mt-0.5 text-[11px] text-amber-800">{w.hint}</div>}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Rich Decoded Metadata */}
      <div className="grid gap-2.5 text-xs sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-lg border border-slate-200/80 bg-white p-2.5">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Entity &amp; Classification
          </div>
          <div className="mt-1 font-semibold text-slate-900">{item.companyTypeLabel}</div>
          <div className="mt-0.5 text-[11px] text-slate-600">{item.companyTypeDetail}</div>
        </div>

        {item.nicDecoded ? (
          <div className="rounded-lg border border-slate-200/80 bg-white p-2.5">
            <div className="flex items-center justify-between gap-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              <span>Industry (NIC {item.nicDecoded.code})</span>
              <span className="rounded bg-slate-100 px-1.5 py-0.5 font-normal text-slate-600">
                Div {item.nicDecoded.division}
              </span>
            </div>
            <div className="mt-1 font-semibold text-slate-900">{item.nicDecoded.description}</div>
            <div className="mt-0.5 text-[11px] text-slate-500">{item.nicDecoded.standardHint}</div>
          </div>
        ) : (
          <div className="rounded-lg border border-slate-200/80 bg-white p-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Listing &amp; Jurisdiction
            </div>
            <div className="mt-1 font-semibold text-slate-900">{item.listingStatus}</div>
            <div className="mt-0.5 text-[11px] text-slate-600">{item.listingDetail}</div>
          </div>
        )}

        <div className="rounded-lg border border-slate-200/80 bg-white p-2.5">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Input &amp; Normalization
          </div>
          <div className="mt-1 flex items-center gap-1.5 font-mono text-[11px] text-slate-800">
            {item.isValid ? (
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
            ) : (
              <Info className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            )}
            <span className="truncate" title={item.rawInput}>
              Raw: {JSON.stringify(item.rawInput)}
            </span>
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            {item.normalizationNotes.length > 0
              ? item.normalizationNotes.join(' · ')
              : 'Exact canonical formatting'}
            {item.duplicateOfLine !== null &&
              ` · Duplicate of Line ${item.duplicateOfLine} (${item.occurrenceCount}× in batch)`}
          </div>
        </div>
      </div>
    </div>
  );
}
