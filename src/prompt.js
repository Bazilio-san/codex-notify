import readline from 'node:readline/promises';

export async function withPrompts(callback) {
  if (!process.stdin.isTTY) {
    throw new Error('Для первоначальной настройки запустите codex-notify install в интерактивном терминале.');
  }
  const prompt = readline.createInterface({ input: process.stdin, output: process.stdout });
  try {
    return await callback(prompt);
  } finally {
    prompt.close();
  }
}

export async function askRequired(prompt, question, currentValue = '') {
  while (true) {
    const suffix = currentValue ? ' (нажмите Enter, чтобы сохранить текущее значение)' : '';
    const answer = (await prompt.question(`${question}${suffix}: `)).trim();
    if (answer) {
      return answer;
    }
    if (currentValue) {
      return currentValue;
    }
    console.log('Значение не может быть пустым.');
  }
}
