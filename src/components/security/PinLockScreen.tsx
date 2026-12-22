import { useCallback, useEffect, useState } from 'react';
import { Delete, Fingerprint, Lock } from 'lucide-react';
import { useLuna } from '@/src/context/LunaContext';
import {
  isBiometricAvailable,
  verifyBiometricCredential,
  verifyPin,
} from '@/src/services/security';

interface PinLockScreenProps {
  onUnlock: () => void;
}

const KEYPAD_ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
];

export function PinLockScreen({ onUnlock }: PinLockScreenProps) {
  const { state } = useLuna();
  const { security } = state.settings;

  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);
  const [bioReady, setBioReady] = useState(false);

  useEffect(() => {
    let mounted = true;
    if (security.biometricEnabled && security.biometricCredentialId) {
      isBiometricAvailable().then((avail) => {
        if (mounted) setBioReady(avail);
      });
    }
    return () => {
      mounted = false;
    };
  }, [security.biometricEnabled, security.biometricCredentialId]);

  const checkPin = useCallback(
    async (candidate: string) => {
      if (!security.pinHash || !security.pinSalt) {
        onUnlock();
        return;
      }
      setChecking(true);
      const ok = await verifyPin(candidate, security.pinHash, security.pinSalt);
      setChecking(false);

      if (ok) {
        setPin('');
        setError('');
        onUnlock();
      } else {
        setError('Неверный PIN-код. Попробуйте ещё раз.');
        setPin('');
      }
    },
    [security.pinHash, security.pinSalt, onUnlock]
  );

  const appendDigit = useCallback(
    (digit: string) => {
      if (checking) return;
      setError('');
      setPin((prev) => {
        if (prev.length >= 4) return prev;
        const next = prev + digit;
        if (next.length === 4) {
          void checkPin(next);
        }
        return next;
      });
    },
    [checking, checkPin]
  );

  const removeDigit = useCallback(() => {
    if (checking) return;
    setError('');
    setPin((prev) => prev.slice(0, -1));
  }, [checking]);

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (/^\d$/.test(event.key)) {
        appendDigit(event.key);
      } else if (event.key === 'Backspace') {
        removeDigit();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [appendDigit, removeDigit]);

  const handleBiometric = async () => {
    if (!security.biometricCredentialId) return;
    setError('');
    const ok = await verifyBiometricCredential(security.biometricCredentialId);
    if (ok) {
      onUnlock();
    } else {
      setError('Не удалось подтвердить биометрию. Введите PIN-код.');
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-luna-bg px-6 py-10 pt-safe pb-safe">
      <div className="w-full max-w-xs flex flex-col items-center gap-7 luna-fade-in">
        <div className="flex flex-col items-center gap-3 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-3xl bg-luna-accent-soft text-luna-accent">
            <Lock className="h-6 w-6" aria-hidden="true" />
          </span>
          <div className="space-y-1">
            <h1 className="font-display text-3xl font-semibold text-luna-text">
              LUNA
            </h1>
            <p className="text-sm text-luna-text-muted">
              Введите 4-значный PIN-код
            </p>
          </div>
        </div>

        {/* Индикатор 4 цифр */}
        <div
          className="flex items-center gap-4"
          aria-label={`Введено цифр: ${pin.length} из 4`}
        >
          {[0, 1, 2, 3].map((idx) => (
            <span
              key={idx}
              className={`h-3.5 w-3.5 rounded-full border-2 transition-colors ${
                idx < pin.length
                  ? 'border-luna-accent bg-luna-accent'
                  : 'border-luna-border bg-transparent'
              }`}
            />
          ))}
        </div>

        <div className="min-h-[20px] text-center">
          {error && (
            <p role="alert" className="text-xs text-luna-period">
              {error}
            </p>
          )}
        </div>

        {/* Клавиатура */}
        <div className="w-full grid grid-cols-3 gap-3">
          {KEYPAD_ROWS.flat().map((digit) => (
            <button
              key={digit}
              type="button"
              disabled={checking}
              onClick={() => appendDigit(digit)}
              className="luna-card flex min-h-[60px] items-center justify-center rounded-2xl text-2xl font-medium text-luna-text tabular-nums hover:bg-luna-surface-muted active:scale-[0.97] transition-all"
            >
              {digit}
            </button>
          ))}

          {bioReady ? (
            <button
              type="button"
              onClick={handleBiometric}
              className="luna-card flex min-h-[60px] items-center justify-center rounded-2xl text-luna-accent hover:bg-luna-accent-soft transition-colors"
              aria-label="Разблокировать по биометрии"
            >
              <Fingerprint className="h-6 w-6" aria-hidden="true" />
            </button>
          ) : (
            <div />
          )}

          <button
            type="button"
            disabled={checking}
            onClick={() => appendDigit('0')}
            className="luna-card flex min-h-[60px] items-center justify-center rounded-2xl text-2xl font-medium text-luna-text tabular-nums hover:bg-luna-surface-muted active:scale-[0.97] transition-all"
          >
            0
          </button>

          <button
            type="button"
            disabled={checking || pin.length === 0}
            onClick={removeDigit}
            className="luna-card flex min-h-[60px] items-center justify-center rounded-2xl text-luna-text-muted hover:bg-luna-surface-muted hover:text-luna-text disabled:opacity-40 transition-colors"
            aria-label="Стереть цифру"
          >
            <Delete className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
