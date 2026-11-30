import type {
  ApiValidationError,
  Candidate,
  CandidateFilters,
  CandidateNote,
  CandidatePatch,
  CandidatePayload,
  NotesResponse,
  PaginatedCandidates,
} from '@/types/candidate';

/** URL base de la API del tracker, definida en .env.local. */
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'https://playground.4geeks.com/tracker/api/v1';

/** El listado pide todas las candidaturas en una sola página (la campaña tiene unas 100). */
const LIST_LIMIT = 200;

/** Error de la API con el código HTTP y un mensaje legible para el usuario. */
export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

const isValidationError = (body: unknown): body is ApiValidationError =>
  typeof body === 'object' && body !== null && Array.isArray((body as ApiValidationError).detail);

/** Convierte una respuesta de error en un mensaje que el equipo de People pueda entender. */
const buildErrorMessage = (status: number, body: unknown): string => {
  if (isValidationError(body)) {
    const fields = body.detail.map((item) => String(item.loc[item.loc.length - 1])).join(', ');
    return `Revisa los datos enviados (${fields}).`;
  }
  if (status === 404) return 'No se ha encontrado la candidatura.';
  if (status >= 500) return 'El servidor del tracker no responde ahora mismo. Inténtalo de nuevo en unos minutos.';
  return `La petición ha fallado (código ${status}).`;
};

/** Hace una petición a la API con async/await y gestiona los errores HTTP y de red. */
const request = async <T>(path: string, init: RequestInit = {}): Promise<T> => {
  const headers: HeadersInit = init.body ? { 'Content-Type': 'application/json' } : {};

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, { ...init, headers, cache: 'no-store' });
  } catch {
    throw new ApiError('No se ha podido conectar con el tracker. Revisa tu conexión.', 0);
  }

  if (response.status === 204) return undefined as T;

  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) throw new ApiError(buildErrorMessage(response.status, body), response.status);
  return body as T;
};

const buildQuery = (filters: CandidateFilters): string => {
  const params = new URLSearchParams({ limit: String(LIST_LIMIT) });
  if (filters.status) params.set('status', filters.status);
  if (filters.stage) params.set('stage', filters.stage);
  if (filters.search) params.set('search', filters.search);
  return params.toString();
};

/** GET /records — listado filtrado por estado, etapa y búsqueda por nombre o email. */
export const getCandidates = (filters: CandidateFilters): Promise<PaginatedCandidates> =>
  request<PaginatedCandidates>(`/records?${buildQuery(filters)}`);

/** GET /records/:id — ficha completa de una candidatura. */
export const getCandidate = (id: string): Promise<Candidate> => request<Candidate>(`/records/${encodeURIComponent(id)}`);

/** POST /records — registra una candidatura nueva. */
export const createCandidate = (payload: CandidatePayload): Promise<Candidate> =>
  request<Candidate>('/records', { method: 'POST', body: JSON.stringify(payload) });

/** PUT /records/:id — reemplaza los datos de una candidatura. */
export const replaceCandidate = (id: string, payload: CandidatePayload): Promise<Candidate> =>
  request<Candidate>(`/records/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(payload) });

/** PATCH /records/:id — cambia solo el estado o la etapa. */
export const patchCandidate = (id: string, patch: CandidatePatch): Promise<Candidate> =>
  request<Candidate>(`/records/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(patch) });

/** GET /records/:id/notes — notas internas de una candidatura. */
export const getNotes = async (id: string): Promise<CandidateNote[]> => {
  const response = await request<NotesResponse>(`/records/${encodeURIComponent(id)}/notes`);
  return response.data;
};

/** POST /records/:id/notes — añade una nota interna. */
export const addNote = (id: string, content: string): Promise<CandidateNote> =>
  request<CandidateNote>(`/records/${encodeURIComponent(id)}/notes`, {
    method: 'POST',
    body: JSON.stringify({ content }),
  });

/** DELETE /records/:id/notes/:note_id — elimina una nota. */
export const deleteNote = (id: string, noteId: string): Promise<void> =>
  request<void>(`/records/${encodeURIComponent(id)}/notes/${encodeURIComponent(noteId)}`, { method: 'DELETE' });

/** Mensaje legible para cualquier error capturado. */
export const getErrorMessage = (error: unknown): string =>
  error instanceof ApiError ? error.message : 'Ha ocurrido un error inesperado.';
