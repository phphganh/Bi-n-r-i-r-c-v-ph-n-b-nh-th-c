export type ToastType = 'info' | 'success' | 'error';

interface ToastProps {
  message: string | null;
  type: ToastType;
}

export function Toast({ message, type }: ToastProps) {
  if (!message) return null;

  const colorClass =
    type === 'success'
      ? 'bg-emerald-600'
      : type === 'error'
        ? 'bg-rose-600'
        : 'bg-indigo-600';

  return (
    <div className="fixed top-5 right-5 z-50 transition-all duration-300 pointer-events-none">
      <div
        role="status"
        aria-live="polite"
        className={`flex items-center gap-2 px-4 py-3 rounded-xl shadow-lg text-sm font-semibold text-white ${colorClass}`}
      >
        <span>{message}</span>
      </div>
    </div>
  );
}
