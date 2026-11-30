import { AlertCircle, ArrowUpRight, Building2, FileText, Sparkles } from 'lucide-react';
import { useState } from 'react';

interface EmptyStateReferenceProps {
  onSelectExample: (value: string) => void;
  onLoadSampleBatch: () => void;
  onLoadStressBatch: () => void;
}

const CIN_ANATOMY = [
  {
    id: 'listing',
    chars: 'L',
    pos: 'Pos 1',
    title: 'Listing Status',
    desc: 'L = Listed on a stock exchange (NSE/BSE); U = Unlisted company.',
    tone: 'bg-blue-50 border-blue-200 text-blue-900',
  },
  {
    id: 'nic',
    chars: '17110',
    pos: 'Pos 2–6',
    title: 'Industry (NIC Code)',
    desc: '5-digit National Industrial Classification code (NIC-2004 / NIC-2008). 17110 = Textiles.',
    tone: 'bg-indigo-50 border-indigo-200 text-indigo-900',
  },
  {
    id: 'state',
    chars: 'MH',
    pos: 'Pos 7–8',
    title: 'State / UT Code',
    desc: '2-letter Registrar of Companies (RoC) state code (e.g. MH, DL, KA, TG, TN).',
    tone: 'bg-emerald-50 border-emerald-200 text-emerald-900',
  },
  {
    id: 'year',
    chars: '1973',
    pos: 'Pos 9–12',
    title: 'Incorporation Year',
    desc: '4-digit year of incorporation (1850 to present).',
    tone: 'bg-amber-50 border-amber-200 text-amber-900',
  },
  {
    id: 'type',
    chars: 'PLC',
    pos: 'Pos 13–15',
    title: 'Company Type',
    desc: 'PTC (Private), PLC (Public), OPC (One Person), GOI/SGC (Govt), NPL (Sec 8), FTC, etc.',
    tone: 'bg-violet-50 border-violet-200 text-violet-900',
  },
  {
    id: 'serial',
    chars: '019786',
    pos: 'Pos 16–21',
    title: 'ROC Registration No.',
    desc: '6-digit sequential registration number assigned by the RoC (starts at 000001).',
    tone: 'bg-slate-100 border-slate-300 text-slate-900',
  },
] as const;

const QUICK_EXAMPLES = [
  {
    label: 'Reliance · Listed Public',
    code: 'L17110MH1973PLC019786',
    tag: 'CIN',
  },
  {
    label: 'First Indian LLP',
    code: 'AAA-0001',
    tag: 'LLPIN',
  },
  {
    label: 'Telangana Pvt Ltd',
    code: 'U72900TG2020PTC146598',
    tag: 'CIN',
  },
  {
    label: 'One Person Company',
    code: 'U22100MP2017OPC043595',
    tag: 'OPC',
  },
  {
    label: 'NTPC · Central Govt PSU',
    code: 'L40101DL1975GOI007966',
    tag: 'GOI',
  },
  {
    label: 'Broken CIN (Error Demo)',
    code: 'L1711OMH2099XYZ000000',
    tag: 'Invalid',
  },
] as const;

export function EmptyStateReference({
  onSelectExample,
  onLoadSampleBatch,
  onLoadStressBatch,
}: EmptyStateReferenceProps) {
  const [activeSeg, setActiveSeg] = useState<string>('listing');
  const currentSeg = CIN_ANATOMY.find((s) => s.id === activeSeg) ?? CIN_ANATOMY[0];

  return (
    <section
      aria-label="CIN and LLPIN format reference"
      className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-7"
    >
      <div className="flex flex-col gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
            <FileText className="h-3.5 w-3.5 text-blue-700" />
            MCA Format Reference
          </div>
          <h2 className="mt-2 text-lg font-semibold tracking-tight text-[#0B1F3A]">
            Paste any mix of CINs and LLPINs above to decode them instantly
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Click any block below to inspect how a 21-character CIN or LLPIN (<code className="whitespace-nowrap font-mono text-xs text-slate-800">AAA-1234</code>) is structured, or try a preset batch.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onLoadSampleBatch}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B1F3A] px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#14345E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Load 15-Line Sample Mix
          </button>
          <button
            type="button"
            onClick={onLoadStressBatch}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            Test 500-Line Batch
          </button>
        </div>
      </div>

      {/* Interactive Anatomy Grid */}
      <div className="mt-6 grid gap-5 lg:grid-cols-12">
        {/* CIN Interactive Anatomy */}
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 lg:col-span-8">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-blue-700" />
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                21-Character Company CIN Anatomy
              </span>
            </div>
            <span className="text-[11px] text-slate-500">Tap a segment to inspect</span>
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5">
            {CIN_ANATOMY.map((seg) => {
              const isSelected = seg.id === activeSeg;
              return (
                <button
                  key={seg.id}
                  type="button"
                  onClick={() => setActiveSeg(seg.id)}
                  className={`group rounded-lg border px-2.5 py-2 text-left transition ${
                    seg.tone
                  } ${
                    isSelected
                      ? 'ring-2 ring-blue-600 ring-offset-1'
                      : 'opacity-85 hover:opacity-100'
                  }`}
                >
                  <div className="text-[10px] font-medium opacity-75">{seg.pos}</div>
                  <div className="font-mono text-sm font-bold tracking-wider sm:text-base">
                    {seg.chars}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-3 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#0B1F3A]">
              <span>{currentSeg.title}</span>
              <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-600">
                {currentSeg.pos}
              </span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">{currentSeg.desc}</p>
          </div>
        </div>

        {/* LLPIN Anatomy */}
        <div className="rounded-xl border border-teal-200/70 bg-teal-50/30 p-4 lg:col-span-4">
          <div className="text-xs font-semibold uppercase tracking-wider text-teal-900">
            LLPIN Structure (LLPs)
          </div>
          <div className="mt-3 flex items-center gap-1.5">
            <div className="rounded-lg border border-teal-200 bg-white px-3 py-2">
              <div className="text-[10px] text-teal-700">Pos 1–3</div>
              <div className="font-mono text-base font-bold text-teal-950">AAA</div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white px-2.5 py-2">
              <div className="text-[10px] text-slate-500">Pos 4</div>
              <div className="font-mono text-base font-bold text-slate-700">-</div>
            </div>
            <div className="rounded-lg border border-teal-200 bg-white px-3 py-2">
              <div className="text-[10px] text-teal-700">Pos 5–8</div>
              <div className="font-mono text-base font-bold text-teal-950">1234</div>
            </div>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-slate-600">
            Assigned sequentially by MCA (starts at <code className="whitespace-nowrap rounded bg-white px-1 py-0.5 font-mono text-[11px] text-teal-900">AAA-0001</code>). Unlike CINs, LLPINs do{' '}
            <span className="font-medium text-slate-800">not</span> encode state, listing status, or incorporation year.
          </p>
        </div>
      </div>

      {/* Clickable Quick Test Examples */}
      <div className="mt-5 border-t border-slate-100 pt-4">
        <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Try a single identifier
        </div>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {QUICK_EXAMPLES.map((ex) => (
            <button
              key={ex.code}
              type="button"
              onClick={() => onSelectExample(ex.code)}
              className="group inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-left transition hover:border-blue-300 hover:bg-blue-50/40"
            >
              <span
                className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                  ex.tag === 'Invalid'
                    ? 'bg-rose-50 text-rose-700'
                    : ex.tag === 'LLPIN'
                      ? 'bg-teal-50 text-teal-700'
                      : 'bg-blue-50 text-blue-700'
                }`}
              >
                {ex.tag}
              </span>
              <span className="font-mono text-xs font-medium text-slate-900">{ex.code}</span>
              <span className="hidden text-[11px] text-slate-500 sm:inline">· {ex.label}</span>
              <ArrowUpRight className="h-3 w-3 text-slate-400 transition group-hover:text-blue-600" />
            </button>
          ))}
        </div>

        <div className="mt-3 flex items-center gap-1.5 text-[11px] text-slate-500">
          <AlertCircle className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          <span>
            Supports bulk pastes up to thousands of lines, blank-line preservation, duplicate detection, and CSV export — 100% locally in your browser.
          </span>
        </div>
      </div>
    </section>
  );
}
