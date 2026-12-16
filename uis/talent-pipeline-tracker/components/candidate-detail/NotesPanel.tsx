'use client';

import { type FormEvent, useState } from 'react';
import { useCandidateNotes } from '@/hooks/useCandidateNotes';
import { getErrorMessage } from '@/lib/api';
import { formatDateTime } from '@/lib/format';
import { Alert } from '@/components/ui/Alert';
import { ErrorState } from '@/components/ui/ErrorState';
import { LoadingState } from '@/components/ui/LoadingState';

type Feedback = { tone: 'success' | 'error'; message: string } | null;

/** Notas internas: listado (GET), alta (POST) y baja (DELETE) sin recargar la página. */
export const NotesPanel = ({ recordId }: { recordId: string }) => {
  const { isLoading, error, notes, createNote, removeNote, reload } = useCandidateNotes(recordId);
  const [draft, setDraft] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const content = draft.trim();
    if (!content) {
      setFeedback({ tone: 'error', message: 'Escribe el contenido de la nota antes de guardarla.' });
      return;
    }
    setIsSaving(true);
    setFeedback(null);
    try {
      await createNote(content);
      setDraft('');
      setFeedback({ tone: 'success', message: 'Nota añadida.' });
    } catch (saveError) {
      setFeedback({ tone: 'error', message: `No se ha podido añadir la nota. ${getErrorMessage(saveError)}` });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (noteId: string) => {
    setDeletingId(noteId);
    setFeedback(null);
    try {
      await removeNote(noteId);
      setFeedback({ tone: 'success', message: 'Nota eliminada.' });
    } catch (deleteError) {
      setFeedback({ tone: 'error', message: `No se ha podido eliminar la nota. ${getErrorMessage(deleteError)}` });
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section className="space-y-4 rounded-xl bg-white p-5 ring-1 ring-steel/30">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-display text-lg font-semibold">Notas internas</h2>
        {!isLoading && !error && <span className="text-xs text-deep-ocean/60">{notes.length} en total</span>}
      </div>

      <form onSubmit={handleSubmit} className="space-y-2">
        <label htmlFor="new-note" className="sr-only">
          Nueva nota
        </label>
        <textarea
          id="new-note"
          rows={3}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Ej. Buena comunicación en la entrevista personal; validar disponibilidad para el turno de Zaragoza."
          className="w-full rounded-lg border-0 px-3 py-2 text-sm ring-1 ring-steel/50 focus:ring-2 focus:ring-signal"
        />
        <button
          type="submit"
          disabled={isSaving}
          className="rounded-lg bg-midnight px-4 py-2 text-sm font-semibold text-white hover:bg-deep-ocean disabled:opacity-60"
        >
          {isSaving ? 'Guardando…' : 'Añadir nota'}
        </button>
      </form>

      {feedback && (
        <Alert tone={feedback.tone} onDismiss={() => setFeedback(null)}>
          {feedback.message}
        </Alert>
      )}

      {isLoading && <LoadingState label="Cargando notas…" />}
      {!isLoading && error && <ErrorState message={error} onRetry={reload} />}
      {!isLoading && !error && notes.length === 0 && (
        <p className="text-sm text-deep-ocean/60">Todavía no hay notas sobre esta candidatura.</p>
      )}
      {!isLoading && !error && notes.length > 0 && (
        <ul className="space-y-3">
          {notes.map((note) => (
            <li key={note.id} className="rounded-lg bg-cloud p-3 text-sm">
              <p className="whitespace-pre-line text-midnight">{note.content}</p>
              <div className="mt-2 flex items-center justify-between gap-3 text-xs text-deep-ocean/60">
                <time dateTime={note.created_at}>{formatDateTime(note.created_at)}</time>
                <button
                  type="button"
                  onClick={() => handleDelete(note.id)}
                  disabled={deletingId !== null}
                  className="font-medium text-rose-700 hover:underline disabled:opacity-50"
                >
                  {deletingId === note.id ? 'Eliminando…' : 'Eliminar'}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};
