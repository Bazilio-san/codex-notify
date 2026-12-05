import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const execute = promisify(execFile);
const script = fileURLToPath(new URL('./show-toast.ps1', import.meta.url));

export async function showWindowsNotification(title, message) {
  if (process.platform !== 'win32') {
    throw new Error('Для системных уведомлений Windows запустите codex-notify в Windows.');
  }
  try {
    await execute('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', script], {
      windowsHide: true,
      env: { ...process.env, CODEX_TOAST_TITLE: title, CODEX_TOAST_MESSAGE: message },
    });
  } catch (error) {
    throw new Error(`Не удалось отправить уведомление Windows. ${error.stderr?.trim() || error.message}`);
  }
}
