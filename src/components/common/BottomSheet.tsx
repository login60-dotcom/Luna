import React, { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';

const openSheetStack: string[] = [];

interface BottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxWidthClass?: string;
}

export function BottomSheet({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  footer,
  maxWidthClass = 'sm:max-w-lg',
}: BottomSheetProps) {
  const sheetId = useId();
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!isOpen) return;

    openSheetStack.push(sheetId);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.key === 'Escape' &&
        openSheetStack[openSheetStack.length - 1] === sheetId
      ) {
        event.stopPropagation();
        onCloseRef.current();
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      const idx = openSheetStack.lastIndexOf(sheetId);
      if (idx !== -1) {
        openSheetStack.splice(idx, 1);
      }
      if (openSheetStack.length === 0) {
        document.body.style.overflow = previousOverflow;
      }
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, sheetId]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby={`${sheetId}-title`}
    >
      <div
        className="absolute inset-0 bg-black/45 backdrop-blur-[2px] transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        className={`relative z-10 flex w-full ${maxWidthClass} max-h-[90dvh] flex-col rounded-t-3xl sm:rounded-3xl border border-luna-border bg-luna-surface shadow-2xl luna-fade-in`}
      >
        <div
          className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-luna-border sm:hidden"
          aria-hidden="true"
        />

        <div className="flex items-start justify-between gap-4 border-b border-luna-border px-5 py-4 sm:px-6">
          <div className="min-w-0 space-y-0.5">
            <h2
              id={`${sheetId}-title`}
              className="font-display text-2xl font-semibold text-luna-text leading-tight"
            >
              {title}
            </h2>
            {subtitle && (
              <p className="text-xs text-luna-text-muted leading-snug">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-luna-text-muted hover:bg-luna-surface-muted hover:text-luna-text transition-colors"
            aria-label="Закрыть окно"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          {children}
        </div>

        {footer && (
          <div className="border-t border-luna-border px-5 py-4 sm:px-6 pb-safe">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
