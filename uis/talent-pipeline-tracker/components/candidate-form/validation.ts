import type { CandidatePayload } from '@/types/candidate';

/** Valores del formulario tal como los escribe el usuario (todo texto). */
export interface CandidateFormValues {
  full_name: string;
  email: string;
  phone: string;
  position: string;
  linkedin_url: string;
  cv_url: string;
  experience_years: string;
}

export type CandidateFormErrors = Partial<Record<keyof CandidateFormValues, string>>;

export const EMPTY_FORM: CandidateFormValues = {
  full_name: '',
  email: '',
  phone: '',
  position: '',
  linkedin_url: '',
  cv_url: '',
  experience_years: '',
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const isValidUrl = (value: string): boolean => {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
};

/** Comprueba los campos obligatorios de RecordCreate antes de enviar el formulario. */
export const validateCandidateForm = (values: CandidateFormValues): CandidateFormErrors => {
  const errors: CandidateFormErrors = {};

  if (!values.full_name.trim()) errors.full_name = 'El nombre completo es obligatorio.';
  if (!values.email.trim()) errors.email = 'El email es obligatorio.';
  else if (!EMAIL_PATTERN.test(values.email.trim())) errors.email = 'Introduce un email válido.';
  if (!values.phone.trim()) errors.phone = 'El teléfono es obligatorio.';
  if (!values.position.trim()) errors.position = 'El puesto es obligatorio.';

  if (!values.experience_years.trim()) {
    errors.experience_years = 'Indica los años de experiencia.';
  } else {
    const years = Number(values.experience_years.replace(',', '.'));
    if (Number.isNaN(years) || years < 0 || years > 60) {
      errors.experience_years = 'Introduce un número entre 0 y 60.';
    }
  }

  if (values.linkedin_url.trim() && !isValidUrl(values.linkedin_url.trim())) {
    errors.linkedin_url = 'Introduce una URL completa (https://…).';
  }
  if (values.cv_url.trim() && !isValidUrl(values.cv_url.trim())) {
    errors.cv_url = 'Introduce una URL completa (https://…).';
  }

  return errors;
};

/** Convierte los valores del formulario en el cuerpo que espera la API. */
export const toPayload = (values: CandidateFormValues): CandidatePayload => ({
  full_name: values.full_name.trim(),
  email: values.email.trim(),
  phone: values.phone.trim(),
  position: values.position.trim(),
  linkedin_url: values.linkedin_url.trim() || null,
  cv_url: values.cv_url.trim() || null,
  experience_years: Number(values.experience_years.replace(',', '.')),
});

/** Rellena el formulario con los datos de una candidatura existente. */
export const toFormValues = (payload: CandidatePayload): CandidateFormValues => ({
  full_name: payload.full_name,
  email: payload.email,
  phone: payload.phone,
  position: payload.position,
  linkedin_url: payload.linkedin_url ?? '',
  cv_url: payload.cv_url ?? '',
  experience_years: String(payload.experience_years),
});
