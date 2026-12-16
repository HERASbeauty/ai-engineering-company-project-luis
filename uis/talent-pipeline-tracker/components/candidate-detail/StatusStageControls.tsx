'use client';

import { useState } from 'react';
import { getErrorMessage, patchCandidate } from '@/lib/api';
import { isCandidateStage, isCandidateStatus, STAGE_LABELS, STATUS_LABELS } from '@/lib/labels';
import { Alert } from '@/components/ui/Alert';
import { CANDIDATE_STAGES, CANDIDATE_STATUSES, type Candidate, type CandidatePatch } from '@/types/candidate';

interface StatusStageControlsProps {
  candidate: Candidate;
  onUpdated: (candidate: Candidate) => void;
}

type Feedback = { tone: 'success' | 'error'; message: string } | null;

const selectClass =
  'mt-1 w-full rounded-lg border-0 bg-white px-3 py-2 text-sm ring-1 ring-steel/50 focus:ring-2 focus:ring-signal disabled:opacity-60';

/** Cambia el estado o la etapa con una sola interacción (PATCH /records/:id). */
export const StatusStageControls = ({ candidate, onUpdated }: StatusStageControlsProps) => {
  const [savingField, setSavingField] = useState<keyof CandidatePatch | null>(null);
  const [feedback, setFeedback] = useState<Feedback>(null);

  const save = async (patch: CandidatePatch, successMessage: string) => {
    const field = patch.status ? 'status' : 'stage';
    setSavingField(field);
    setFeedback(null);
    try {
      const updated = await patchCandidate(candidate.id, patch);
      onUpdated(updated);
      setFeedback({ tone: 'success', message: successMessage });
    } catch (error) {
      setFeedback({ tone: 'error', message: `No se ha podido guardar el cambio. ${getErrorMessage(error)}` });
    } finally {
      setSavingField(null);
    }
  };

  return (
    <section className="space-y-3 rounded-xl bg-white p-5 ring-1 ring-steel/30">
      <h2 className="font-display text-lg font-semibold">Avanzar en el proceso</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-xs font-medium text-deep-ocean/80">
          Estado
          <select
            value={candidate.status}
            disabled={savingField !== null}
            onChange={(event) => {
              const status = event.target.value;
              if (isCandidateStatus(status)) save({ status }, `Estado actualizado a «${STATUS_LABELS[status]}».`);
            }}
            className={selectClass}
          >
            {CANDIDATE_STATUSES.map((status) => (
              <option key={status} value={status}>
                {STATUS_LABELS[status]}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs font-medium text-deep-ocean/80">
          Etapa
          <select
            value={candidate.stage}
            disabled={savingField !== null}
            onChange={(event) => {
              const stage = event.target.value;
              if (isCandidateStage(stage)) save({ stage }, `Etapa actualizada a «${STAGE_LABELS[stage]}».`);
            }}
            className={selectClass}
          >
            {CANDIDATE_STAGES.map((stage) => (
              <option key={stage} value={stage}>
                {STAGE_LABELS[stage]}
              </option>
            ))}
          </select>
        </label>
      </div>
      {savingField && (
        <p role="status" className="text-xs text-deep-ocean/70">
          Guardando {savingField === 'status' ? 'estado' : 'etapa'}…
        </p>
      )}
      {feedback && (
        <Alert tone={feedback.tone} onDismiss={() => setFeedback(null)}>
          {feedback.message}
        </Alert>
      )}
    </section>
  );
};
