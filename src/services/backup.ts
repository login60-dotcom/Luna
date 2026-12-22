import type { LunaState } from '@/src/types/luna';
import { getTodayISO } from '@/src/engine/dateUtils';
import { validateBackupObject } from '@/src/engine/validation';
import { migrateState } from '@/src/services/storage';

interface LunaBackupEnvelope extends LunaState {
  app: 'LUNA';
  exportedAt: string;
}

export function exportLunaBackup(state: LunaState): void {
  const payload: LunaBackupEnvelope = {
    app: 'LUNA',
    exportedAt: new Date().toISOString(),
    ...state,
    // Не выгружаем биометрический ключ, привязанный к конкретному устройству
    settings: {
      ...state.settings,
      security: {
        ...state.settings.security,
        biometricEnabled: false,
        biometricCredentialId: undefined,
      },
    },
  };

  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = `luna-backup-${getTodayISO()}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function parseLunaBackupFile(file: File): Promise<{
  ok: boolean;
  state?: LunaState;
  error?: string;
}> {
  if (file.size > 10 * 1024 * 1024) {
    return {
      ok: false,
      error: 'Файл слишком большой (максимум 10 МБ).',
    };
  }

  let parsed: unknown;
  try {
    const text = await file.text();
    parsed = JSON.parse(text);
  } catch {
    return {
      ok: false,
      error: 'Не удалось прочитать JSON-файл. Проверьте, что файл не повреждён.',
    };
  }

  const check = validateBackupObject(parsed);
  if (!check.valid) {
    return { ok: false, error: check.error };
  }

  const migrated = migrateState(parsed);
  return { ok: true, state: migrated };
}
