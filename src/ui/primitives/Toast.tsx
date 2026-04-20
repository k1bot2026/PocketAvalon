import { useToast } from '@/hooks/useToast';
import './Toast.css';

export function ToastLayer() {
  const { toasts, dismiss } = useToast();
  return (
    <div className="pa-toast-layer" aria-live="polite" aria-atomic>
      {toasts.map((t) => (
        <div
          key={t.id}
          className="pa-toast"
          data-variant={t.variant}
          onClick={() => dismiss(t.id)}
          role="status"
        >
          {t.message}
        </div>
      ))}
    </div>
  );
}
