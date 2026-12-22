import { useState } from 'react';
import { Download, Share, Smartphone } from 'lucide-react';
import { usePWAInstall } from '@/src/hooks/usePWAInstall';
import { BottomSheet } from '@/src/components/common/BottomSheet';

export function PWAInstallCard() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return (
      <section className="luna-card rounded-3xl p-5 flex items-center gap-3.5">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-luna-accent-soft text-luna-accent">
          <Smartphone className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="space-y-0.5">
          <p className="text-sm font-semibold text-luna-text">
            LUNA установлена на устройство
          </p>
          <p className="text-xs text-luna-text-muted">
            Приложение работает в полноэкранном режиме и доступно без интернета.
          </p>
        </div>
      </section>
    );
  }

  return (
    <>
      <section className="luna-card rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5 min-w-0">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-luna-accent-soft text-luna-accent">
            <Download className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="space-y-0.5 min-w-0">
            <p className="text-sm font-semibold text-luna-text">
              Установить приложение LUNA
            </p>
            <p className="text-xs text-luna-text-muted leading-relaxed">
              {isInstallable
                ? 'Добавьте LUNA на главный экран для быстрого доступа и работы без интернета.'
                : isIOS
                  ? 'На iPhone и iPad добавьте LUNA на экран «Домой» через меню Safari.'
                  : 'Откройте меню браузера и выберите «Установить приложение» или «Добавить на главный экран».'}
            </p>
          </div>
        </div>

        {isInstallable ? (
          <button
            type="button"
            onClick={() => void install()}
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-luna-accent px-5 py-2.5 text-sm font-medium text-white hover:bg-luna-accent-hover transition-colors whitespace-nowrap"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Установить</span>
          </button>
        ) : isIOS ? (
          <button
            type="button"
            onClick={() => setShowIOSGuide(true)}
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-luna-accent px-5 py-2.5 text-sm font-medium text-white hover:bg-luna-accent-hover transition-colors whitespace-nowrap"
          >
            <Share className="h-4 w-4" aria-hidden="true" />
            <span>Как установить</span>
          </button>
        ) : null}
      </section>

      <BottomSheet
        isOpen={showIOSGuide}
        onClose={() => setShowIOSGuide(false)}
        title="Установка на iPhone / iPad"
        maxWidthClass="sm:max-w-sm"
        footer={
          <button
            type="button"
            onClick={() => setShowIOSGuide(false)}
            className="min-h-[44px] w-full rounded-xl bg-luna-accent px-5 py-2.5 text-sm font-medium text-white hover:bg-luna-accent-hover transition-colors"
          >
            Понятно
          </button>
        }
      >
        <ol className="space-y-3 text-sm text-luna-text-muted leading-relaxed list-decimal list-inside">
          <li>
            Нажмите кнопку <strong className="text-luna-text">Поделиться</strong>{' '}
            в нижней панели Safari.
          </li>
          <li>
            Пролистайте список вниз и выберите{' '}
            <strong className="text-luna-text">На экран «Домой»</strong>.
          </li>
          <li>
            Подтвердите нажатием <strong className="text-luna-text">Добавить</strong>{' '}
            — LUNA откроется как полноценное приложение без строки браузера.
          </li>
        </ol>
      </BottomSheet>
    </>
  );
}
