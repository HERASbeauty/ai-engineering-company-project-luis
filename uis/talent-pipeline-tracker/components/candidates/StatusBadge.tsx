import { STAGE_LABELS, STATUS_LABELS, STATUS_STYLES } from '@/lib/labels';
import type { CandidateStage, CandidateStatus } from '@/types/candidate';

export const StatusBadge = ({ status }: { status: CandidateStatus }) => (
  <span
    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${
      STATUS_STYLES[status] ?? 'bg-cloud text-deep-ocean ring-steel/40'
    }`}
  >
    {STATUS_LABELS[status] ?? status}
  </span>
);

export const StageLabel = ({ stage }: { stage: CandidateStage }) => (
  <span className="inline-flex items-center gap-1.5 text-sm text-deep-ocean">
    <span className="h-1.5 w-1.5 rounded-full bg-flow" aria-hidden="true" />
    {STAGE_LABELS[stage] ?? stage}
  </span>
);
