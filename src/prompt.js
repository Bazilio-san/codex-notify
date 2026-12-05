import readline from 'node:readline/promises';

export async function withPrompts(callback) {
  if (!process.stdin.isTTY) {
    throw new Error('Run codex-notify install in an interactive terminal to set up notifications.');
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
    const suffix = currentValue ? ' (press Enter to keep the current value)' : '';
    const answer = (await prompt.question(`${question}${suffix}: `)).trim();
    if (answer) {
      return answer;
    }
    if (currentValue) {
      return currentValue;
    }
    console.log('Enter a value to continue.');
  }
}
