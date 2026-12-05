import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const execute = promisify(execFile);
const script = fileURLToPath(new URL('./show-toast.ps1', import.meta.url));

export async function showWindowsNotification(title, message, icon = 'complete') {
  if (process.platform !== 'win32') {
    throw new Error('Run codex-notify on Windows to receive desktop notifications.');
  }
  try {
    await execute('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', script], {
      windowsHide: true,
      env: {
        ...process.env,
        CODEX_TOAST_TITLE: title,
        CODEX_TOAST_MESSAGE: message,
        CODEX_TOAST_ICON: new URL(`./icons/${icon}.png`, import.meta.url).href,
      },
    });
  } catch (error) {
    throw new Error(`Could not send the Windows notification. ${error.stderr?.trim() || error.message}`);
  }
}
