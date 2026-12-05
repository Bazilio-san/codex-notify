import path from 'node:path';

import { loadConfig } from './config.js';
import { showWindowsNotification } from './windows.js';

export const questionMatcher = '^(functions\\.)?request_user_input(_async)?$';
const questionTool = new RegExp(questionMatcher);

export async function notifyQuestion(event, config = loadConfig(), show = showWindowsNotification) {
  if (!config.windows.enabled || event.hook_event_name !== 'PreToolUse' || !questionTool.test(event.tool_name)) return;
  const questions = event.tool_input?.questions;
  if (!Array.isArray(questions)) return;
  const asyncForm = event.tool_name.endsWith('_async');
  const text = questions.map((item) => asyncForm ? item?.title : item?.question)
    .find((value) => typeof value === 'string' && value.trim());
  if (!text) return;

  const cwd = event.cwd || process.cwd();
  const preview = Array.from(text.trim()).slice(0, 100).join('');
  await show(path.basename(cwd) || cwd, preview, 'question');
}
