import type { AnatomySegment } from '../lib/identifierParser';

interface SegmentRibbonProps {
  segments: AnatomySegment[];
  compact?: boolean;
}

const SEGMENT_TONES = {
  ok: 'border-slate-200 bg-slate-50/80 text-slate-900',
  warning: 'border-amber-300 bg-amber-50 text-amber-950',
  error: 'border-rose-300 bg-rose-50 text-rose-900 ring-1 ring-rose-200',
} as const;

const LABEL_TONES = {
  ok: 'text-slate-500',
  warning: 'text-amber-700',
  error: 'text-rose-700 font-semibold',
} as const;

export function SegmentRibbon({ segments, compact = false }: SegmentRibbonProps) {
  if (segments.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-wrap gap-1.5" aria-label="Identifier segment breakdown">
      {segments.map((seg) => (
        <div
          key={`${seg.key}-${seg.positions}`}
          className={`rounded-lg border transition-colors ${SEGMENT_TONES[seg.status]} ${
            compact ? 'px-2 py-1' : 'px-2.5 py-1.5'
          }`}
          title={`${seg.label} (Pos ${seg.positions}): ${seg.meaning}`}
        >
          <div className="flex items-center justify-between gap-2 text-[10px] uppercase tracking-wider">
            <span className={LABEL_TONES[seg.status]}>{seg.label}</span>
            <span className="font-mono text-[9px] text-slate-400">#{seg.positions}</span>
          </div>
          <div
            className={`mt-0.5 font-mono font-semibold tracking-wide ${
              compact ? 'text-xs' : 'text-sm'
            }`}
          >
            {seg.value}
          </div>
          {!compact && (
            <div className="mt-0.5 max-w-[180px] truncate text-[11px] text-slate-600">
              {seg.meaning}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
