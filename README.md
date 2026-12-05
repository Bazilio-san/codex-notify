# codex-notify

Get a notification when Codex finishes a turn. Choose Telegram, Windows desktop notifications, or both. Codex launches
the notifier using the `notify` setting in its configuration file.

Windows notifications show the project name. Telegram messages also include your prompt and the final Codex response.
By default, the bot deletes its messages older than 24 hours the next time it sends a notification.

## Requirements

- Node.js 18 or later and the Codex command-line interface (CLI).
- For desktop notifications, run Codex on Windows with Windows PowerShell available.
- For Telegram, create a bot with [@BotFather](https://t.me/BotFather) and send your bot a message before setup.

## Installation

Install the package and start the setup wizard.

```bash
npm install -g @bazilio-san/codex-notify
codex-notify install
```

The wizard saves your preferences to `~/.codex/codex-notify.config.json`, registers the notification command in
`~/.codex/config.toml`, and sends a test notification. Restart Codex if it was already running during setup.

## Enable Windows notifications

Run `codex-notify install` to choose your channels, even if you have already set up Telegram. From a local checkout,
run `node .\bin\cli.js install` in PowerShell from the project root.

- Select **1** for Telegram only.
- Select **2** for Windows desktop notifications only. The built-in Windows PowerShell is sufficient.
- Select **3** for both channels. Press Enter at the Telegram bot token prompt to keep your saved token.

To send another test notification to your selected channels, run the command below. From a local checkout, use
`node .\bin\cli.js test`.

```bash
codex-notify test
```

## Configuration

The following example shows a Telegram configuration in `~/.codex/codex-notify.config.json`.

```json
{
  "windows": {
    "enabled": false
  },
  "telegram": {
    "enabled": true,
    "token": "123456789:ABC...",
    "chatId": "123456789",
    "deleteAfterHours": 24,
    "includeLastMessage": true
  },
  "debug": false
}
```

Environment variables override the corresponding settings in the configuration file.

- `CODEX_NOTIFY_TELEGRAM_TOKEN` sets the bot token.
- `CODEX_NOTIFY_TELEGRAM_CHAT_ID` sets the ID of the private chat or group.
- `CODEX_NOTIFY_TELEGRAM=0` disables Telegram messages.
- `CODEX_NOTIFY_WINDOWS=1` enables Windows desktop notifications. Set it to `0` to disable them.
- `CODEX_NOTIFY_INCLUDE_LAST_MESSAGE=0` omits the final Codex response from Telegram messages.
- `CODEX_NOTIFY_DEBUG=1` includes the thread ID in Telegram messages and enables diagnostic output.

Set `deleteAfterHours` to `0` to turn off automatic deletion of older Telegram messages.

## Uninstall

```bash
codex-notify uninstall
npm uninstall -g @bazilio-san/codex-notify
```

The first command removes the package's `notify` entry from the Codex configuration and keeps your channel settings
for future installations.

## Supported Codex events

Windows completion notifications show the project and the first line of your request. When Codex opens a question
form, a separate Windows notification shows the project and the first 100 characters of the first question.
Setup registers a `PreToolUse` hook for the question tools. Review and trust this hook using `/hooks` in Codex
or Settings > Hooks in the desktop app. Existing installations can run setup again to register the hook.

## License

MIT

## Publishing

Run the release script from a clean `master` branch. It increments the patch version, runs the checks, creates a
commit and tag, pushes them to GitHub, and publishes the package to npm with public access.

```bash
npm run release
```

To publish the version already specified in `package.json`, run `npm run release:current`.
