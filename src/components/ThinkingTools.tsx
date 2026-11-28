import React, { useState } from 'react';
import { HelpCircle, ChevronDown, ChevronUp, FileEdit } from 'lucide-react';
import { ThinkThroughAnalysis } from '../game/teaching';
import { PreCommitmentNote } from '../game/types';

interface ThinkThroughPanelProps {
  analysis: ThinkThroughAnalysis;
  buttonLabel?: string;
}

export const ThinkThroughPanel: React.FC<ThinkThroughPanelProps> = ({
  analysis,
  buttonLabel = 'Help me think this through',
}) => {
  const [open, setOpen] = useState(false);

  return (
    <div className="rounded-xl border border-[#DFCEBE] bg-[#FFF1E6]">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs font-semibold text-[#5C0B1D] hover:bg-[#F7E5D6] rounded-xl transition-colors duration-150 cursor-pointer"
      >
        <span className="inline-flex items-center gap-1.5">
          <HelpCircle className="w-3.5 h-3.5 shrink-0" />
          {buttonLabel}
        </span>
        {open ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
      </button>

      {open && (
        <div className="px-3.5 pb-3.5 pt-2 border-t border-[#DFCEBE] text-xs space-y-2.5">
          <div>
            <div className="font-bold text-[#261914]">{analysis.headline}</div>
            <div className="text-[11px] font-medium text-[#5C0B1D] mt-0.5">{analysis.principle}</div>
          </div>

          <div className="space-y-1">
            <div className="text-[11px] font-bold text-[#261914]">Current Figures &amp; Evidence</div>
            <ul className="space-y-1 text-[11px] text-[#4A3B34]">
              {analysis.factsAndFigures.map((fact, idx) => (
                <li key={idx} className="leading-relaxed">
                  • {fact}
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-1.5">
            <div className="text-[11px] font-bold text-[#261914]">Credible Alternatives</div>
            <ul className="space-y-1.5 text-[11px]">
              {analysis.alternatives.map((alt, idx) => (
                <li key={idx} className="bg-[#FFF8F4] border border-[#DFCEBE] rounded-lg p-2.5">
                  <div className="font-semibold text-[#5C0B1D]">{alt.label}</div>
                  <div className="text-[#4A3B34] mt-0.5">{alt.tradeOff}</div>
                </li>
              ))}
            </ul>
          </div>

          <div className="pt-1.5 border-t border-[#DFCEBE] text-[11px] text-[#9A6700]">
            <strong>Watch Out:</strong> {analysis.watchOut}
          </div>
        </div>
      )}
    </div>
  );
};

interface PreCommitmentFormProps {
  note: PreCommitmentNote;
  onChange: (next: PreCommitmentNote) => void;
  presets?: {
    expected?: string[];
    evidence?: string[];
    reconsiderIf?: string[];
  };
}

export const PreCommitmentForm: React.FC<PreCommitmentFormProps> = ({
  note,
  onChange,
  presets,
}) => {
  const [open, setOpen] = useState(false);

  return (
    <div className="rounded-xl border border-[#DFCEBE] bg-[#FFF8F4]">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs font-medium text-[#4A3B34] hover:text-[#261914] hover:bg-[#FFF1E6] rounded-xl transition-colors duration-150 cursor-pointer"
      >
        <span className="inline-flex items-center gap-1.5">
          <FileEdit className="w-3.5 h-3.5 text-[#B88A2C]" />
          Optional: Record your expectation before committing
        </span>
        {open ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
      </button>

      {open && (
        <div className="px-3.5 pb-3.5 pt-2 border-t border-[#DFCEBE] space-y-2.5 text-xs">
          <div>
            <label className="block text-[11px] font-semibold text-[#261914] mb-1">
              What do you expect to happen?
            </label>
            <input
              type="text"
              value={note.expected}
              onChange={(e) => onChange({ ...note, expected: e.target.value })}
              placeholder="e.g., Pay back outlay within 4 rounds while keeping $400 reserve"
              className="w-full rounded-lg bg-white border border-[#DFCEBE] px-2.5 py-1.5 text-xs text-[#261914] placeholder:text-[#8D7E74] focus:outline-none focus:border-[#5C0B1D]"
            />
            {presets?.expected && (
              <div className="flex flex-wrap gap-1.5 mt-1">
                {presets.expected.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => onChange({ ...note, expected: p })}
                    className="text-[10px] px-2 py-0.5 bg-[#FFF1E6] hover:bg-[#EFE0CF] text-[#4A3B34] border border-[#DFCEBE] rounded cursor-pointer"
                  >
                    {p}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#261914] mb-1">
              What evidence supports this?
            </label>
            <input
              type="text"
              value={note.evidence}
              onChange={(e) => onChange({ ...note, evidence: e.target.value })}
              placeholder="e.g., Verified ledger net +$240/rd and Silas’s finding"
              className="w-full rounded-lg bg-white border border-[#DFCEBE] px-2.5 py-1.5 text-xs text-[#261914] placeholder:text-[#8D7E74] focus:outline-none focus:border-[#5C0B1D]"
            />
            {presets?.evidence && (
              <div className="flex flex-wrap gap-1.5 mt-1">
                {presets.evidence.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => onChange({ ...note, evidence: p })}
                    className="text-[10px] px-2 py-0.5 bg-[#FFF1E6] hover:bg-[#EFE0CF] text-[#4A3B34] border border-[#DFCEBE] rounded cursor-pointer"
                  >
                    {p}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#261914] mb-1">
              What would make you reconsider?
            </label>
            <input
              type="text"
              value={note.reconsiderIf}
              onChange={(e) => onChange({ ...note, reconsiderIf: e.target.value })}
              placeholder="e.g., If cash drops below $250 or drydock stays unverified"
              className="w-full rounded-lg bg-white border border-[#DFCEBE] px-2.5 py-1.5 text-xs text-[#261914] placeholder:text-[#8D7E74] focus:outline-none focus:border-[#5C0B1D]"
            />
            {presets?.reconsiderIf && (
              <div className="flex flex-wrap gap-1.5 mt-1">
                {presets.reconsiderIf.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => onChange({ ...note, reconsiderIf: p })}
                    className="text-[10px] px-2 py-0.5 bg-[#FFF1E6] hover:bg-[#EFE0CF] text-[#4A3B34] border border-[#DFCEBE] rounded cursor-pointer"
                  >
                    {p}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
