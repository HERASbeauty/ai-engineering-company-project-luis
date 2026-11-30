interface ErrorStateProps {
  message: string;
  onRetry?: () => void;
}

export const ErrorState = ({ message, onRetry }: ErrorStateProps) => (
  <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-rose-50 p-5 text-sm text-rose-800 ring-1 ring-rose-200">
    <span>
      <strong className="font-semibold">No se ha podido cargar la información.</strong> {message}
    </span>
    {onRetry && (
      <button
        type="button"
        onClick={onRetry}
        className="rounded-md bg-white px-3 py-1.5 font-medium text-rose-800 ring-1 ring-rose-300 hover:bg-rose-100"
      >
        Reintentar
      </button>
    )}
  </div>
);
