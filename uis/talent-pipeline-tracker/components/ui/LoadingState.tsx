export const LoadingState = ({ label = 'Cargando…' }: { label?: string }) => (
  <div role="status" className="flex items-center gap-3 rounded-xl bg-white p-6 text-sm text-deep-ocean/80 ring-1 ring-steel/30">
    <span className="h-4 w-4 animate-spin rounded-full border-2 border-signal border-t-transparent" aria-hidden="true" />
    {label}
  </div>
);
