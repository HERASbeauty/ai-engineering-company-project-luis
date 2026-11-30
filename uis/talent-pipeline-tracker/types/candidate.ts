/** Estados posibles de una candidatura, tal como los define la API del tracker. */
export const CANDIDATE_STATUSES = ['received', 'in_progress', 'selected', 'discarded'] as const;
export type CandidateStatus = (typeof CANDIDATE_STATUSES)[number];

/** Etapas del proceso de selección, tal como las define la API del tracker. */
export const CANDIDATE_STAGES = [
  'pending',
  'review',
  'personal_interview',
  'technical_interview',
  'offer_presented',
] as const;
export type CandidateStage = (typeof CANDIDATE_STAGES)[number];

/** Nota interna del equipo de People & Talent sobre una candidatura. */
export interface CandidateNote {
  id: string;
  record_id: string;
  content: string;
  created_at: string;
}

/** Candidatura completa (RecordOut en la API). */
export interface Candidate {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  position: string;
  linkedin_url: string | null;
  cv_url: string | null;
  status: CandidateStatus;
  stage: CandidateStage;
  experience_years: number;
  notes_count: number;
  applied_at: string;
  updated_at: string;
}

/** Datos que se envían al crear (POST) o reemplazar (PUT) una candidatura (RecordCreate). */
export interface CandidatePayload {
  full_name: string;
  email: string;
  phone: string;
  position: string;
  linkedin_url: string | null;
  cv_url: string | null;
  experience_years: number;
}

/** Cambio parcial de estado o etapa (RecordPatch). */
export interface CandidatePatch {
  status?: CandidateStatus;
  stage?: CandidateStage;
}

/** Filtros del listado; coinciden con los query params de GET /records. */
export interface CandidateFilters {
  status?: CandidateStatus;
  stage?: CandidateStage;
  search?: string;
}

/** Respuesta paginada de GET /records. */
export interface PaginatedCandidates {
  total: number;
  page: number;
  limit: number;
  data: Candidate[];
}

/** Respuesta de GET /records/:id/notes. */
export interface NotesResponse {
  data: CandidateNote[];
  meta: { total: number };
}

/** Error de validación de la API (422). */
export interface ApiValidationError {
  detail: { loc: (string | number)[]; msg: string; type: string }[];
}
