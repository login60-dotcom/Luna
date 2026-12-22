import React, { useEffect, useRef, useState } from 'react';
import {
  Download,
  Fingerprint,
  KeyRound,
  Lock,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import { useLuna } from '@/src/context/LunaContext';
import { BottomSheet } from '@/src/components/common/BottomSheet';
import { ConfirmDialog } from '@/src/components/common/ConfirmDialog';
import {
  hashPin,
  isBiometricAvailable,
  registerBiometricCredential,
  verifyPin,
} from '@/src/services/security';
import { exportLunaBackup, parseLunaBackupFile } from '@/src/services/backup';
import type { LunaState } from '@/src/types/luna';

interface PrivacySettingsProps {
  onLockNow: () => void;
}

type PinModalMode = 'setup' | 'disable' | null;

export function PrivacySettings({ onLockNow }: PrivacySettingsProps) {
  const { state, updateSettings, replaceState, resetAllData, pushToast } =
    useLuna();
  const { security } = state.settings;

  const [bioAvailable, setBioAvailable] = useState(false);
  const [pinModal, setPinModal] = useState<PinModalMode>(null);
  const [pinInput, setPinInput] = useState('');
  const [pinConfirm, setPinConfirm] = useState('');
  const [pinError, setPinError] = useState('');

  const [pendingImport, setPendingImport] = useState<LunaState | null>(null);
  const [resetStep, setResetStep] = useState<0 | 1 | 2>(0);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let active = true;
    isBiometricAvailable().then((avail) => {
      if (active) setBioAvailable(avail);
    });
    return () => {
      active = false;
    };
  }, []);

  const openPinModal = (mode: PinModalMode) => {
    setPinInput('');
    setPinConfirm('');
    setPinError('');
    setPinModal(mode);
  };

  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinError('');

    if (pinModal === 'setup') {
      if (!/^\d{4}$/.test(pinInput)) {
        setPinError('PIN-код должен состоять ровно из 4 цифр.');
        return;
      }
      if (pinInput !== pinConfirm) {
        setPinError('Введённые PIN-коды не совпадают.');
        return;
      }
      const { hash, salt } = await hashPin(pinInput);
      updateSettings({
        security: {
          ...security,
          pinEnabled: true,
          pinHash: hash,
          pinSalt: salt,
        },
      });
      pushToast('PIN-код установлен');
      setPinModal(null);
      return;
    }

    if (pinModal === 'disable') {
      if (!security.pinHash || !security.pinSalt) {
        setPinModal(null);
        return;
      }
      const ok = await verifyPin(pinInput, security.pinHash, security.pinSalt);
      if (!ok) {
        setPinError('Неверный текущий PIN-код.');
        return;
      }
      updateSettings({
        security: {
          pinEnabled: false,
          pinHash: undefined,
          pinSalt: undefined,
          biometricEnabled: false,
          biometricCredentialId: undefined,
        },
      });
      pushToast('Блокировка PIN-кодом отключена', 'info');
      setPinModal(null);
    }
  };

  const handleToggleBiometric = async () => {
    if (!security.pinEnabled) {
      pushToast('Сначала включите PIN-код в качестве резервного входа', 'info');
      return;
    }

    if (security.biometricEnabled) {
      updateSettings({
        security: {
          ...security,
          biometricEnabled: false,
          biometricCredentialId: undefined,
        },
      });
      pushToast('Биометрическая защита отключена', 'info');
      return;
    }

    const result = await registerBiometricCredential();
    if (!result.ok || !result.credentialId) {
      pushToast(result.error ?? 'Биометрия недоступна', 'error');
      return;
    }

    updateSettings({
      security: {
        ...security,
        biometricEnabled: true,
        biometricCredentialId: result.credentialId,
      },
    });
    pushToast('Биометрическая защита подключена');
  };

  const handleExport = () => {
    exportLunaBackup(state);
    pushToast('Резервная копия сохранена в JSON');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const result = await parseLunaBackupFile(file);
    if (!result.ok || !result.state) {
      pushToast(result.error ?? 'Ошибка импорта файла', 'error');
      return;
    }
    setPendingImport(result.state);
  };

  return (
    <section className="luna-card rounded-3xl p-6 space-y-6">
      <div className="space-y-1">
        <h2 className="text-base font-semibold text-luna-text">
          Приватность и безопасность
        </h2>
        <p className="text-xs text-luna-text-muted leading-relaxed">
          Ваши записи хранятся только локально в этом браузере. Приложение не отправляет интимные данные на серверы и не использует рекламные трекеры.
        </p>
      </div>

      {/* PIN и биометрия */}
      <div className="divide-y divide-luna-border">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3.5 first:pt-1">
          <div className="space-y-0.5 min-w-0">
            <p className="inline-flex items-center gap-2 text-sm font-medium text-luna-text">
              <KeyRound className="h-4 w-4 text-luna-accent" aria-hidden="true" />
              <span>Защита PIN-кодом</span>
            </p>
            <p className="text-xs text-luna-text-muted">
              {security.pinEnabled
                ? 'Включена (хранится только криптографический хеш PBKDF2)'
                : 'Запрашивает 4-значный код при открытии приложения'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            {security.pinEnabled ? (
              <>
                <button
                  type="button"
                  onClick={onLockNow}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-luna-border bg-luna-bg px-3.5 py-2 text-xs font-medium text-luna-text hover:bg-luna-surface-muted transition-colors"
                >
                  <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Заблокировать</span>
                </button>
                <button
                  type="button"
                  onClick={() => openPinModal('disable')}
                  className="min-h-[40px] rounded-xl border border-luna-period/30 bg-luna-period-soft px-3.5 py-2 text-xs font-medium text-luna-period hover:opacity-90 transition-opacity"
                >
                  Отключить
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => openPinModal('setup')}
                className="min-h-[40px] rounded-xl bg-luna-accent px-4 py-2 text-xs font-medium text-white hover:bg-luna-accent-hover transition-colors"
              >
                Установить PIN
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3.5">
          <div className="space-y-0.5 min-w-0">
            <p className="inline-flex items-center gap-2 text-sm font-medium text-luna-text">
              <Fingerprint
                className="h-4 w-4 text-luna-secondary"
                aria-hidden="true"
              />
              <span>Биометрическая защита</span>
            </p>
            <p className="text-xs text-luna-text-muted">
              {bioAvailable
                ? security.biometricEnabled
                  ? 'Face ID / отпечаток пальца подключены'
                  : 'Поддерживается этим устройством (требуется включённый PIN)'
                : 'Не поддерживается в текущем браузере или контексте'}
            </p>
          </div>
          <button
            type="button"
            disabled={!bioAvailable}
            onClick={handleToggleBiometric}
            className="min-h-[40px] shrink-0 rounded-xl border border-luna-border bg-luna-bg px-4 py-2 text-xs font-medium text-luna-text hover:bg-luna-surface-muted disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
          >
            {security.biometricEnabled ? 'Отключить' : 'Подключить'}
          </button>
        </div>
      </div>

      {/* Резервные копии и сброс */}
      <div className="border-t border-luna-border pt-5 space-y-3">
        <p className="text-xs font-semibold text-luna-text">
          Управление локальными данными
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-luna-border bg-luna-bg px-4 py-2.5 text-sm font-medium text-luna-text hover:bg-luna-surface-muted transition-colors"
          >
            <Download className="h-4 w-4 text-luna-accent" aria-hidden="true" />
            <span>Экспорт копии (JSON)</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-luna-border bg-luna-bg px-4 py-2.5 text-sm font-medium text-luna-text hover:bg-luna-surface-muted transition-colors"
          >
            <Upload className="h-4 w-4 text-luna-secondary" aria-hidden="true" />
            <span>Импорт копии</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={handleImportFile}
          />
        </div>

        <button
          type="button"
          onClick={() => setResetStep(1)}
          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-luna-period/30 bg-luna-period-soft px-4 py-2.5 text-sm font-medium text-luna-period hover:opacity-90 transition-opacity"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
          <span>Удалить все данные приложения</span>
        </button>

        <p className="inline-flex items-start gap-2 text-[11px] text-luna-text-muted leading-relaxed pt-1">
          <ShieldCheck
            className="h-4 w-4 shrink-0 text-luna-accent mt-0.5"
            aria-hidden="true"
          />
          <span>
            Облачная синхронизация не включена по умолчанию — все записи существуют исключительно на этом устройстве. Регулярно сохраняйте резервную копию JSON, если планируете менять телефон или очищать данные браузера.
          </span>
        </p>
      </div>

      {/* Модалка настройки / отключения PIN */}
      <BottomSheet
        isOpen={pinModal !== null}
        onClose={() => setPinModal(null)}
        title={pinModal === 'setup' ? 'Установить PIN-код' : 'Отключить PIN-код'}
        subtitle={
          pinModal === 'setup'
            ? 'Код хранится в виде солёного хеша PBKDF2/SHA-256.'
            : 'Подтвердите текущий код, чтобы снять блокировку.'
        }
        maxWidthClass="sm:max-w-sm"
        footer={
          <div className="flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setPinModal(null)}
              className="min-h-[44px] rounded-xl border border-luna-border px-4 py-2 text-sm font-medium text-luna-text hover:bg-luna-surface-muted"
            >
              Отмена
            </button>
            <button
              type="submit"
              form="luna-pin-form"
              className="min-h-[44px] rounded-xl bg-luna-accent px-5 py-2 text-sm font-medium text-white hover:bg-luna-accent-hover"
            >
              {pinModal === 'setup' ? 'Сохранить' : 'Отключить'}
            </button>
          </div>
        }
      >
        <form id="luna-pin-form" onSubmit={handlePinSubmit} className="space-y-4">
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-luna-text-muted">
              {pinModal === 'setup' ? 'Новый PIN (4 цифры)' : 'Текущий PIN'}
            </span>
            <input
              type="password"
              inputMode="numeric"
              pattern="\d{4}"
              maxLength={4}
              value={pinInput}
              onChange={(e) => {
                setPinInput(e.target.value.replace(/\D/g, '').slice(0, 4));
                setPinError('');
              }}
              placeholder="••••"
              required
              className="min-h-[46px] w-full rounded-xl border border-luna-border bg-luna-bg px-4 py-2 text-center text-xl tracking-[0.4em] text-luna-text tabular-nums"
            />
          </label>

          {pinModal === 'setup' && (
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-luna-text-muted">
                Повторите PIN-код
              </span>
              <input
                type="password"
                inputMode="numeric"
                pattern="\d{4}"
                maxLength={4}
                value={pinConfirm}
                onChange={(e) => {
                  setPinConfirm(e.target.value.replace(/\D/g, '').slice(0, 4));
                  setPinError('');
                }}
                placeholder="••••"
                required
                className="min-h-[46px] w-full rounded-xl border border-luna-border bg-luna-bg px-4 py-2 text-center text-xl tracking-[0.4em] text-luna-text tabular-nums"
              />
            </label>
          )}

          {pinError && (
            <p role="alert" className="text-xs text-luna-period">
              {pinError}
            </p>
          )}
        </form>
      </BottomSheet>

      {/* Подтверждение импорта */}
      <ConfirmDialog
        isOpen={Boolean(pendingImport)}
        onClose={() => setPendingImport(null)}
        onConfirm={() => {
          if (pendingImport) {
            replaceState(pendingImport);
            setPendingImport(null);
          }
        }}
        title="Восстановить резервную копию?"
        description={
          pendingImport
            ? `Текущие локальные данные будут заменены данными из файла (циклов: ${pendingImport.cycles.length}, дней с записями: ${Object.keys(pendingImport.dailyLogs).length}).`
            : ''
        }
        confirmLabel="Восстановить"
        cancelLabel="Отмена"
        isDestructive={false}
      />

      {/* Двойное подтверждение полного удаления */}
      <ConfirmDialog
        isOpen={resetStep === 1}
        onClose={() => setResetStep(0)}
        onConfirm={() => window.setTimeout(() => setResetStep(2), 50)}
        title="Удалить все данные?"
        description="Это действие очистит историю циклов, дневник, симптомы, интимные отметки и настройки. Рекомендуем сначала сделать экспорт копии JSON."
        confirmLabel="Продолжить"
        cancelLabel="Отмена"
        isDestructive
      />

      <ConfirmDialog
        isOpen={resetStep === 2}
        onClose={() => setResetStep(0)}
        onConfirm={() => {
          resetAllData();
          setResetStep(0);
        }}
        title="Точно удалить без возможности восстановления?"
        description="Все локальные данные LUNA на этом устройстве будут удалены окончательно."
        confirmLabel="Да, удалить всё"
        cancelLabel="Оставить данные"
        isDestructive
      />
    </section>
  );
}
