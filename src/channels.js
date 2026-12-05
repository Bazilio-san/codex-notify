export async function deliver(config, telegram, windows) {
  const deliveries = [];
  if (config.telegram.enabled && config.telegram.token && config.telegram.chatId) {
    deliveries.push(telegram());
  }
  if (config.windows.enabled) {
    deliveries.push(windows());
  }
  const results = await Promise.allSettled(deliveries);
  const failures = results.filter((result) => result.status === 'rejected');
  if (failures.length) {
    throw new Error(failures.map((result) => result.reason.message).join('\n'));
  }
  return results.length;
}
