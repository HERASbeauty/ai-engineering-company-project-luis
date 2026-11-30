'use client';

import { useCallback, useEffect, useState } from 'react';
import { addNote, deleteNote, getErrorMessage, getNotes } from '@/lib/api';
import type { CandidateNote } from '@/types/candidate';

interface NotesResult {
  key: string;
  notes?: CandidateNote[];
  error?: string;
}

const byNewest = (a: CandidateNote, b: CandidateNote) => b.created_at.localeCompare(a.created_at);

/** Notas internas de una candidatura: listado, alta y baja con actualización inmediata de la vista. */
export const useCandidateNotes = (recordId: string) => {
  const [reloadCount, setReloadCount] = useState(0);
  const [result, setResult] = useState<NotesResult | null>(null);
  const requestKey = `${recordId}|${reloadCount}`;

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const notes = await getNotes(recordId);
        if (!cancelled) setResult({ key: requestKey, notes: [...notes].sort(byNewest) });
      } catch (error) {
        if (!cancelled) setResult({ key: requestKey, error: getErrorMessage(error) });
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [recordId, requestKey]);

  /** Crea la nota en la API y la añade arriba del listado. Lanza ApiError si falla. */
  const createNote = useCallback(
    async (content: string) => {
      const note = await addNote(recordId, content);
      setResult((current) =>
        current?.notes ? { ...current, notes: [note, ...current.notes] } : current,
      );
    },
    [recordId],
  );

  /** Elimina la nota en la API y la quita del listado. Lanza ApiError si falla. */
  const removeNote = useCallback(
    async (noteId: string) => {
      await deleteNote(recordId, noteId);
      setResult((current) =>
        current?.notes ? { ...current, notes: current.notes.filter((note) => note.id !== noteId) } : current,
      );
    },
    [recordId],
  );

  const reload = useCallback(() => setReloadCount((count) => count + 1), []);
  const isLoading = result?.key !== requestKey;

  return {
    isLoading,
    error: isLoading ? undefined : result?.error,
    notes: isLoading ? [] : (result?.notes ?? []),
    createNote,
    removeNote,
    reload,
  };
};
