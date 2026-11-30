import type { CandidateStage, CandidateStatus } from '@/types/candidate';
import { CANDIDATE_STAGES, CANDIDATE_STATUSES } from '@/types/candidate';

/** Etiquetas visibles del equipo de People & Talent de TrackFlow para cada estado de la API. */
export const STATUS_LABELS: Record<CandidateStatus, string> = {
  received: 'Recibida',
  in_progress: 'En proceso',
  selected: 'Seleccionada',
  discarded: 'Descartada',
};

/** Etiquetas visibles para cada etapa del proceso de selección. */
export const STAGE_LABELS: Record<CandidateStage, string> = {
  pending: 'Pendiente de revisar',
  review: 'Revisión de CV',
  personal_interview: 'Entrevista personal',
  technical_interview: 'Entrevista técnica',
  offer_presented: 'Oferta presentada',
};

/** Clases de color para las insignias de estado. */
export const STATUS_STYLES: Record<CandidateStatus, string> = {
  received: 'bg-steel/20 text-deep-ocean ring-steel/40',
  in_progress: 'bg-signal/10 text-signal ring-signal/30',
  selected: 'bg-emerald-50 text-emerald-700 ring-emerald-600/25',
  discarded: 'bg-rose-50 text-rose-700 ring-rose-600/20',
};

/** Nombres de los campos del formulario y de la ficha, en el idioma del equipo. */
export const FIELD_LABELS = {
  full_name: 'Nombre completo',
  email: 'Email',
  phone: 'Teléfono',
  position: 'Puesto',
  linkedin_url: 'LinkedIn',
  cv_url: 'Enlace al CV',
  experience_years: 'Años de experiencia',
  status: 'Estado',
  stage: 'Etapa',
  applied_at: 'Fecha de candidatura',
  updated_at: 'Última actualización',
} as const;

export const isCandidateStatus = (value: string | null | undefined): value is CandidateStatus =>
  !!value && (CANDIDATE_STATUSES as readonly string[]).includes(value);

export const isCandidateStage = (value: string | null | undefined): value is CandidateStage =>
  !!value && (CANDIDATE_STAGES as readonly string[]).includes(value);
