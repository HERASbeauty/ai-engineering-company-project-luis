import type { ReactNode } from 'react';

interface AlertProps {
  tone: 'success' | 'error';
  children: ReactNode;
  onDismiss?: () => void;
}

const TONES = {
  success: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  error: 'bg-rose-50 text-rose-800 ring-rose-200',
};

/** Mensaje de resultado tras una operación (éxito o error). */
export const Alert = ({ tone, children, onDismiss }: AlertProps) => (
  <div
    role={tone === 'error' ? 'alert' : 'status'}
    className={`flex items-start justify-between gap-3 rounded-lg px-4 py-3 text-sm ring-1 ${TONES[tone]}`}
  >
    <span>{children}</span>
    {onDismiss && (
      <button type="button" onClick={onDismiss} aria-label="Cerrar aviso" className="leading-none opacity-70 hover:opacity-100">
        ×
      </button>
    )}
  </div>
);
