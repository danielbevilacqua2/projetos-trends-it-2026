import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

interface AlertBannerProps {
  variant: 'error' | 'success' | 'info';
  message: string;
  onDismiss?: () => void;
}

export function AlertBanner({ variant, message, onDismiss }: AlertBannerProps) {
  const Icon =
    variant === 'error' ? AlertCircle : variant === 'success' ? CheckCircle2 : Info;

  return (
    <div
      className={`alert alert-${variant}`}
      role={variant === 'error' ? 'alert' : 'status'}
      aria-live={variant === 'error' ? 'assertive' : 'polite'}
    >
      <Icon size={18} className="alert-icon" aria-hidden="true" />
      <span className="alert-text">{message}</span>
      {onDismiss && (
        <button
          type="button"
          className="icon-btn"
          onClick={onDismiss}
          aria-label="Fechar aviso"
        >
          <X size={16} />
        </button>
      )}
    </div>
  );
}
