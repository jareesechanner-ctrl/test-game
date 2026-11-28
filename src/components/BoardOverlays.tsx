import React from 'react';
import { CheckCircle2, Circle, Clock, X, XCircle } from 'lucide-react';
import { getObjectiveProgressText } from '../game/objectives';
import { GameState } from '../game/types';

interface ObjectivesModalProps {
  open: boolean;
  state: GameState;
  onClose: () => void;
}

export const ObjectivesModal: React.FC<ObjectivesModalProps> = ({ open, state, onClose }) => {
  if (!open) return null;
  const completedCount = state.objectives.filter((o) => o.status === 'completed').length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#261914]/65 backdrop-blur-xs p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="objectives-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl rounded-2xl border border-[#DFCEBE] bg-[#FFF8F4] parchment-shadow-lg text-[#261914] my-auto overflow-hidden">
        <div className="px-6 py-4 bg-[#261914] text-white flex items-start justify-between gap-4">
          <div>
            <h2 id="objectives-modal-title" className="font-headline text-2xl font-bold">
              Family Objectives
            </h2>
            <p className="text-xs text-[#DFCEBE] mt-0.5">
              Short-term milestones guiding your expansion across the {state.maxRounds}-round match ({completedCount}{' '}
              / {state.objectives.length} completed).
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

        <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {state.objectives.map((obj) => {
            const Icon =
              obj.status === 'completed'
                ? CheckCircle2
                : obj.status === 'missed'
                  ? XCircle
                  : obj.status === 'pending'
                    ? Clock
                    : Circle;

            const statusColor =
              obj.status === 'completed'
                ? 'text-[#2D6A4F]'
                : obj.status === 'missed'
                  ? 'text-[#BA1A1A]'
                  : obj.status === 'pending'
                    ? 'text-[#615048]'
                    : 'text-[#9A6700]';

            const statusWord =
              obj.status === 'completed'
                ? 'Completed'
                : obj.status === 'missed'
                  ? 'Missed'
                  : obj.status === 'pending'
                    ? 'Upcoming'
                    : `Due Rd ${obj.deadlineRound}`;

            return (
              <div
                key={obj.id}
                className="rounded-xl border border-[#DFCEBE] bg-white p-3.5 space-y-1.5 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-1.5 font-bold text-[#261914]">
                    <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${statusColor}`} />
                    <span>{obj.title}</span>
                  </div>
                  <span className={`text-[11px] font-mono font-semibold shrink-0 ${statusColor}`}>
                    {statusWord}
                  </span>
                </div>
                <p className="text-[#4A3B34] leading-relaxed pl-5.5">{obj.description}</p>
                <div className="text-[11px] text-[#5C0B1D] font-mono font-semibold pl-5.5">
                  {getObjectiveProgressText(state, obj)}
                </div>
                {obj.status === 'active' && (
                  <div className="text-[11px] text-[#615048] pl-5.5">{obj.guidanceHint}</div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

interface ReceiptOverlayProps {
  receipt: GameState['lastReceipt'];
  onDismiss: () => void;
  onOpenDecisionLog: () => void;
}

export const ReceiptOverlay: React.FC<ReceiptOverlayProps> = ({
  receipt,
  onDismiss,
  onOpenDecisionLog,
}) => {
  if (!receipt) return null;

  return (
    <aside
      aria-label="Latest action outcome"
      className="fixed bottom-4 right-4 z-30 w-[calc(100vw-2rem)] max-w-md rounded-2xl border border-[#B88A2C] bg-[#FFF8F4]/95 backdrop-blur-sm p-4 parchment-shadow-lg text-xs text-[#261914] space-y-1.5"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-bold text-[#5C0B1D]">Outcome · {receipt.title}</span>
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenDecisionLog}
            className="text-[11px] font-semibold text-[#5C0B1D] hover:underline underline-offset-2 cursor-pointer"
          >
            Decision Log
          </button>
          <button
            type="button"
            aria-label="Dismiss outcome receipt"
            onClick={onDismiss}
            className="text-[#615048] hover:text-[#261914] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="text-[#261914] leading-relaxed">
        <strong>Your instruction:</strong> {receipt.instruction} →{' '}
        <strong>What happened:</strong> {receipt.whatHappened}
      </div>
      <div className="text-[#4A3B34] leading-relaxed">
        <strong>Why:</strong> {receipt.why}
      </div>
      <div className="text-[#2D6A4F] font-semibold">
        <strong>What changed:</strong> {receipt.whatChanged}
      </div>
      {receipt.opponentResponse && (
        <div className="text-[#4A3B34] leading-relaxed">
          <strong>Opponent response:</strong> {receipt.opponentResponse}
        </div>
      )}
      {receipt.remainingUncertainty && (
        <div className="text-[#9A6700] leading-relaxed">
          <strong>Still uncertain:</strong> {receipt.remainingUncertainty}
        </div>
      )}
      {receipt.recordedExpectation && (
        <div className="pt-1 border-t border-[#DFCEBE] text-[#9A6700]">
          <strong>Expectation check:</strong> “{receipt.recordedExpectation.expected}” —{' '}
          {receipt.judgmentNote}
        </div>
      )}
    </aside>
  );
};
