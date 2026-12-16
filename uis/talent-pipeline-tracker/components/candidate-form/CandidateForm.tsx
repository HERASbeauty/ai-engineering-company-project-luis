'use client';

import { type FormEvent, useState } from 'react';
import { getErrorMessage } from '@/lib/api';
import { FIELD_LABELS } from '@/lib/labels';
import { Alert } from '@/components/ui/Alert';
import type { CandidatePayload } from '@/types/candidate';
import {
  type CandidateFormErrors,
  type CandidateFormValues,
  EMPTY_FORM,
  toPayload,
  validateCandidateForm,
} from './validation';

interface CandidateFormProps {
  initialValues?: CandidateFormValues;
  submitLabel: string;
  /** Envía los datos a la API. Si lanza un error, el formulario lo muestra. */
  onSubmit: (payload: CandidatePayload) => Promise<void>;
}

const FIELDS: { name: keyof CandidateFormValues; type: string; required: boolean; placeholder: string }[] = [
  { name: 'full_name', type: 'text', required: true, placeholder: 'Nombre y apellidos' },
  { name: 'email', type: 'email', required: true, placeholder: 'nombre@ejemplo.com' },
  { name: 'phone', type: 'tel', required: true, placeholder: '+34 600 000 000' },
  { name: 'position', type: 'text', required: true, placeholder: 'Ej. Coordinador/a logístico/a' },
  { name: 'experience_years', type: 'text', required: true, placeholder: 'Ej. 3' },
  { name: 'linkedin_url', type: 'url', required: false, placeholder: 'https://linkedin.com/in/…' },
  { name: 'cv_url', type: 'url', required: false, placeholder: 'https://…/cv.pdf' },
];

/** Formulario compartido para registrar (POST) y editar (PUT) una candidatura. */
export const CandidateForm = ({ initialValues = EMPTY_FORM, submitLabel, onSubmit }: CandidateFormProps) => {
  const [values, setValues] = useState<CandidateFormValues>(initialValues);
  const [errors, setErrors] = useState<CandidateFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const updateField = (name: keyof CandidateFormValues, value: string) => {
    setValues((current) => ({ ...current, [name]: value }));
    if (errors[name]) setErrors((current) => ({ ...current, [name]: undefined }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validationErrors = validateCandidateForm(values);
    setErrors(validationErrors);
    setSubmitError(null);
    if (Object.keys(validationErrors).length > 0) {
      setSubmitError('Revisa los campos marcados antes de enviar.');
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit(toPayload(values));
    } catch (error) {
      setSubmitError(`No se ha podido guardar la candidatura. ${getErrorMessage(error)}`);
      setIsSubmitting(false);
    }
  };

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-5 rounded-xl bg-white p-6 ring-1 ring-steel/30">
      <div className="grid gap-4 sm:grid-cols-2">
        {FIELDS.map((field) => {
          const errorId = `${field.name}-error`;
          return (
            <label key={field.name} className="text-sm font-medium text-deep-ocean">
              {FIELD_LABELS[field.name]}
              {field.required ? <span className="text-rose-600"> *</span> : <span className="font-normal text-deep-ocean/50"> (opcional)</span>}
              <input
                name={field.name}
                type={field.type}
                inputMode={field.name === 'experience_years' ? 'decimal' : undefined}
                value={values[field.name]}
                placeholder={field.placeholder}
                onChange={(event) => updateField(field.name, event.target.value)}
                aria-invalid={errors[field.name] ? true : undefined}
                aria-describedby={errors[field.name] ? errorId : undefined}
                className={`mt-1 w-full rounded-lg border-0 px-3 py-2 font-normal ring-1 focus:ring-2 focus:ring-signal ${
                  errors[field.name] ? 'ring-rose-400' : 'ring-steel/50'
                }`}
              />
              {errors[field.name] && (
                <span id={errorId} className="mt-1 block text-xs font-normal text-rose-700">
                  {errors[field.name]}
                </span>
              )}
            </label>
          );
        })}
      </div>

      {submitError && <Alert tone="error">{submitError}</Alert>}

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded-lg bg-signal px-5 py-2 text-sm font-semibold text-white hover:bg-signal/90 disabled:opacity-60"
        >
          {isSubmitting ? 'Guardando…' : submitLabel}
        </button>
        <span className="text-xs text-deep-ocean/60">Los campos con * son obligatorios.</span>
      </div>
    </form>
  );
};
