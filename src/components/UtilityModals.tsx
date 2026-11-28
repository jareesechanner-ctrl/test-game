import React, { useState } from 'react';
import { Download, Upload, Copy, Check } from 'lucide-react';
import { exportSaveJson, importSaveJson } from '../game/storage';
import { GameState } from '../game/types';

interface SaveLoadModalProps {
  open: boolean;
  state: GameState;
  onClose: () => void;
  onImportState: (imported: GameState) => void;
}

export const SaveLoadModal: React.FC<SaveLoadModalProps> = ({
  open,
  state,
  onClose,
  onImportState,
}) => {
  const [importText, setImportText] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const jsonString = exportSaveJson(state);

  const handleDownload = () => {
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `blood-and-stone-round-${state.round}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(jsonString);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result || '');
      setImportText(content);
      const res = importSaveJson(content);
      if (res.error || !res.state) {
        setErrorMsg(res.error);
      } else {
        setErrorMsg(null);
        onImportState(res.state);
        onClose();
      }
    };
    reader.readAsText(file);
  };

  const handleManualImport = () => {
    const res = importSaveJson(importText);
    if (res.error || !res.state) {
      setErrorMsg(res.error);
      return;
    }
    setErrorMsg(null);
    onImportState(res.state);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#261914]/65 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="saveload-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl rounded-2xl border border-[#DFCEBE] bg-[#FFF8F4] parchment-shadow-lg text-[#261914] overflow-hidden">
        <div className="px-6 py-4 bg-[#261914] text-white">
          <h2 id="saveload-title" className="font-headline text-2xl font-bold">
            Save, Export &amp; Import Ledger
          </h2>
          <p className="text-xs text-[#DFCEBE] mt-0.5">
            Progress saves automatically after every audience, negotiation, tactical exchange, and
            round settlement. Legacy v1 saves are automatically migrated cleanly.
          </p>
        </div>

        <div className="p-6 space-y-4">
          {/* Export Section */}
          <div className="pb-4 border-b border-[#DFCEBE]">
            <div className="text-xs font-bold text-[#5C0B1D] mb-2">
              Export Current Match ({state.playerFamilyName} · Round {state.round})
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#5C0B1D] hover:bg-[#400412] text-white text-xs font-semibold rounded-xl cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Download JSON Save
              </button>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#FFF1E6] hover:bg-[#EFE0CF] text-[#261914] border border-[#DFCEBE] text-xs font-semibold rounded-xl cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-[#2D6A4F]" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied JSON' : 'Copy JSON to Clipboard'}
              </button>
            </div>
          </div>

          {/* Import Section */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#5C0B1D]">Import Saved Match</span>
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#FFF1E6] hover:bg-[#EFE0CF] text-xs font-semibold border border-[#DFCEBE] rounded-lg cursor-pointer">
                <Upload className="w-3.5 h-3.5 text-[#5C0B1D]" />
                Load .json File
                <input
                  type="file"
                  accept=".json,application/json"
                  onChange={handleFileUpload}
                  className="sr-only"
                />
              </label>
            </div>

            <textarea
              rows={5}
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder="Or paste exported JSON save data here..."
              className="w-full rounded-xl bg-white border border-[#DFCEBE] p-2.5 text-xs font-mono text-[#261914] placeholder:text-[#8D7E74] focus:outline-none focus:border-[#5C0B1D]"
            />

            {errorMsg && <div className="text-xs text-[#BA1A1A] font-medium">{errorMsg}</div>}
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#DFCEBE]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold bg-[#FFF1E6] hover:bg-[#EFE0CF] border border-[#DFCEBE] rounded-xl cursor-pointer"
            >
              Close
            </button>
            <button
              type="button"
              disabled={!importText.trim()}
              onClick={handleManualImport}
              className={`px-4 py-2 text-xs font-bold rounded-xl ${
                importText.trim()
                  ? 'bg-[#5C0B1D] hover:bg-[#400412] text-white cursor-pointer'
                  : 'bg-[#EFE0CF] text-[#8D7E74] cursor-not-allowed'
              }`}
            >
              Restore Pasted Save
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface RulesModalProps {
  open: boolean;
  onClose: () => void;
}

export const RulesModal: React.FC<RulesModalProps> = ({ open, onClose }) => {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#261914]/65 backdrop-blur-xs p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rules-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl rounded-2xl border border-[#DFCEBE] bg-[#FFF8F4] parchment-shadow-lg text-[#261914] my-auto overflow-hidden">
        <div className="px-6 py-4 bg-[#261914] text-white flex items-start justify-between gap-4">
          <div>
            <h2 id="rules-title" className="font-headline text-2xl font-bold">
              Leadership Loop &amp; Accounting Rules
            </h2>
            <p className="text-xs text-[#DFCEBE] mt-0.5">
              All prices, sector postures, margins, role limits, and final resale values are inspectable upfront.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 text-xs font-semibold bg-[#4A3B34] hover:bg-[#615048] text-white rounded-lg cursor-pointer"
          >
            Close
          </button>
        </div>

        <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-[#261914] leading-relaxed">
          <div className="space-y-2 rounded-xl bg-[#FFF1E6] border border-[#DFCEBE] p-4">
            <div className="font-bold text-[#5C0B1D]">Round Structure (12 or 20 Rounds)</div>
            <p className="space-y-1">
              1. Receive morning visitors and resolve circumstance events at Headquarters (questions are free).
              <br />
              2. Switch freely between Headquarters, the 2D Territory Map, and the 3D Port Diorama ($0 / 0 actions).
              <br />
              3. Take up to 2 city actions: acquire full deeds or 25%/50% equity stakes, switch sector postures, book supply-chain contracts, negotiate mergers/JVs, upgrade, repair, or deploy squads.
              <br />
              4. End Round anytime. All competing houses move visibly, then everyone settles net income, deferred harvests, wages, and obligations.
            </p>
          </div>

          <div className="space-y-2 rounded-xl bg-[#FFF1E6] border border-[#DFCEBE] p-4">
            <div className="font-bold text-[#5C0B1D]">Sectors, Politics &amp; Victory</div>
            <p>
              <strong>Six Port Sectors:</strong> Real Estate, Shipping, Farming, Cold Storage, Construction, and Retail—each with 3 operating postures and supply-chain synergies.
              <br />
              <strong>Diplomacy &amp; Staff:</strong> Sign truces, lease Shipping/Storage capacity without buying whole properties, hire sector specialists with written mandates, and manage Police Attention (50+ adds compliance surcharges; 75+ risks municipal fines).
              <br />
              <strong>Final Settlement:</strong> Highest Cash + Proportional Resale + Upgrades + District Improvements minus unpaid obligations wins.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

interface ConfirmNewMatchModalProps {
  open: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export const ConfirmNewMatchModal: React.FC<ConfirmNewMatchModalProps> = ({
  open,
  onCancel,
  onConfirm,
}) => {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#261914]/65 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-new-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div className="w-full max-w-md rounded-2xl border border-[#DFCEBE] bg-[#FFF8F4] parchment-shadow-lg text-[#261914] overflow-hidden">
        <div className="px-6 py-4 bg-[#261914] text-white">
          <h2 id="confirm-new-title" className="font-headline text-xl font-bold">
            Open New Match Setup?
          </h2>
        </div>
        <div className="p-6 space-y-5">
          <p className="text-xs text-[#4A3B34] leading-relaxed">
            You can choose a different City Map, Family Profile, or Random Match from Setup. Your
            current autosave stays intact until you confirm launching a new match.
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2 text-xs font-semibold bg-[#FFF1E6] hover:bg-[#EFE0CF] border border-[#DFCEBE] rounded-xl cursor-pointer"
            >
              Stay in Match
            </button>
            <button
              type="button"
              onClick={onConfirm}
              className="px-4 py-2 text-xs font-bold bg-[#5C0B1D] hover:bg-[#400412] text-white rounded-xl cursor-pointer"
            >
              Go to Match Setup
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
