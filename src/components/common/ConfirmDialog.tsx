import { AlertTriangle } from 'lucide-react';
import { BottomSheet } from '@/src/components/common/BottomSheet';

interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  isDestructive?: boolean;
}

export function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Подтвердить',
  cancelLabel = 'Отмена',
  isDestructive = true,
}: ConfirmDialogProps) {
  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      maxWidthClass="sm:max-w-md"
      footer={
        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded-xl border border-luna-border bg-luna-surface px-5 py-2.5 text-sm font-medium text-luna-text hover:bg-luna-surface-muted transition-colors"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className={`min-h-[44px] rounded-xl px-5 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90 ${
              isDestructive ? 'bg-luna-period' : 'bg-luna-accent'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      }
    >
      <div className="flex items-start gap-3.5">
        <span
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${
            isDestructive
              ? 'bg-luna-period-soft text-luna-period'
              : 'bg-luna-accent-soft text-luna-accent'
          }`}
          aria-hidden="true"
        >
          <AlertTriangle className="h-5 w-5" />
        </span>
        <p className="text-sm text-luna-text-muted leading-relaxed pt-1">
          {description}
        </p>
      </div>
    </BottomSheet>
  );
}
