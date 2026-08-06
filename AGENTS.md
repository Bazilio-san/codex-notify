# CLAUDE.md

## Editing files in `.claude/` (Skill /edit-claude-files)

**Never touch anything under `.claude/**` directly — and never even attempt it.** This is absolute and covers
**every kind of change**: creating a new file, editing an existing one, **deleting**, renaming or moving — for
`SKILL.md`, scripts, hooks, agents, supporting files, `settings.json`, anything in the tree. Two layers block
direct access on purpose, so a direct attempt always fails (it is not a glitch, and trying it first is the mistake
to avoid):

- `settings.json` denies the `Write` and `Edit` tools on `.claude/**`.
- The harness blocks direct shell modification of `.claude/` too — `rm`, `mv`, `cp`, `>`/`>>` redirection,
  `sed -i`, and the like. (Reading is fine.)

Do **not** reach for `Write`/`Edit`/`rm` on a `.claude/` path and fall back when it is denied. The FIRST action for
any `.claude/` change is to invoke the `/edit-claude-files` skill and use its
`.claude/skills/edit-claude-files/scripts/fcp.js` channel from the start — `fcp.js` runs as `node` (allowlisted)
and is the ONLY sanctioned way in:

- Create or overwrite: edit a temp file OUTSIDE `.claude/`, then
  `node .claude/skills/edit-claude-files/scripts/fcp.js <.claude/dest> <temp>`.
- Delete: `node .claude/skills/edit-claude-files/scripts/fcp.js --rm <.claude/path> [...]` (files or directories).

Files OUTSIDE `.claude/` (for example `migrations/`, `scripts/`, `AGENTS.md`) are edited normally.

## No legacy paths, no compatibility flags (ABSOLUTE)

When the user approves a change, that change becomes the ONLY reality. Implement the new behavior **unconditionally**
and **delete the code it replaces in the same change**. An approved change is final and must not drag the old behavior
along — the user makes decisions consciously.

**Forbidden without the user's explicit request:**

- Keeping the previous algorithm "for comparison", "for safety", or "to roll back" — delete it.
- Adding a config flag, an environment toggle, or an `if (newMode) … else <old> …` branch to switch between old and
  new. No on/off switches old↔new.
- Building A/B variants. A/B is opt-in ONLY: add it solely when the user explicitly asks, and remove it once the
  decision is made. If you think A/B would help, ask first — do not add it on your own.

Leftover legacy and dead flags clutter the code and waste the user's time deleting them afterwards. Do not hide a new
behavior behind a default-off flag and do not keep the old path for A/B or rollback — if a change must be undone, use
git to revert it, not a runtime switch. (Legitimate product on/off toggles the user wants — e.g. enabling a whole
feature — are a different thing and are fine; the ban is on old↔new compatibility flags.)

## Integrating a worktree branch into master (rebase ONLY — never a merge commit)

Work done in a git worktree (a branch such as `tuning/…` or `feature/…` checked out under a sibling directory) is
brought into `master` **only** by rebasing the branch onto `master` and then fast-forwarding `master` up to it. Do
**not** create a merge commit — no `git merge <branch>` that yields a two-parent commit, and no merge bubble in the
history. The history of `master` stays strictly linear.

The procedure, every time:

- Rebase the branch onto the current `master`: from the worktree run `git rebase master`.
- Resolve any conflicts **intelligently** — read both sides, understand intent, and keep the correct FINAL state
  rather than blindly taking one side. Migrations are the common case: a branch created before a migration squash
  still carries the pre-squash files, so reconcile to the squashed final state and never resurrect a migration that
  `master` deliberately removed.
- Pull `master` up to the rebased branch: from the main checkout run `git merge --ff-only <branch>`. The
  `--ff-only` guard guarantees a fast-forward with no merge commit and fails loudly if the branch was not rebased
  first, which is the signal to go back and rebase.

**Why:**\
A merge commit from a worktree branch that predates a squash (or any other `master` rewrite) creates a confusing
two-parent bubble and can re-introduce content `master` intentionally dropped. A rebase replays only the branch's
real changes on top of the current `master`, so the result is exactly "current master plus this branch's work" —
linear, clean, and auditable.

## Formatting

MD lines ≤120 chars. Break at 120. Target 100-120. No short lines (60-80). Fill to ~120.
Exceptions: URLs, code blocks, tables — no wrap.

### Visual line breaks in lists and legends

When a sentence introduces a set of short parallel items (a legend, a status key, an enumeration of short clauses —
e.g. `Обозначения:`, `Стек:`), render each item on its own visual line instead of running them together on one line:

- Put the introducing phrase (`Обозначения:`) on its own line, ended with a hard break.
- Put each item on its own line, each ended with a Markdown hard break.
- Inside a bullet or paragraph, a labeled sub-clause (`**Осознанно отложено:** …`, `**Why:** …`, `**How to apply:** …`)
  starts on a new visual line: end the preceding line with a hard break so the label is not glued to the prior sentence.

The hard break is a trailing backslash `\` — use it as the default, because it is visible in the source and survives
editors that trim trailing whitespace. Two trailing spaces are an equivalent fallback. These hard-broken lines are
intentionally short and are **exempt** from the "fill to ~120 / no short lines" rule above. The ≤120-char soft wrap
still applies to the continuation lines of a long item.

## Strings (JS)

Never build a string with `+` concatenation. Whenever a string would overflow the 120-column limit and needs to span
several source lines, write it as a single multi-line template literal (backticks) instead of joining `'…' + '…' +`
fragments. Use `${expr}` interpolation rather than `'…' + value` to splice values in. Short single-line strings that
fit within 120 columns stay as plain quotes. For user-facing text where the exact spacing matters (no stray line
breaks), keep the wording on one logical line inside the backticks even if that line is long — the formatter leaves
template-literal contents untouched, which is exactly why they replace `+` wrapping.

## Updating documentation

When I say "скорректируй документацию", "актуализируй доку", "отрази в документации" (or any equivalent request to
update the docs), reflect the changes in the `docs/` following the principles in `docs/documentation-principles.md`.

Read `docs/documentation-principles.md` first and apply its rules to whatever you write.

## Writing prompt-plan documents

When you produce a prompt-plan (an implementation plan written as a prompt for an executor, human or agent):

- **Open with `## Суть`, and put nothing above it.** The very first section under the `# ` title — ahead of the
  note to the executor, ahead of any description of how the system works today — is `## Суть`: a plain-language
  block that tells a NON-PROGRAMMER what this plan changes and why. Everything technical — the state of the system
  today, the code map, the contract, the stages — starts only after it.

  **Structure it; never write a wall of text.** Break the block into short subsections with `### ` headings, in
  this order, using the ones that carry meaning for this plan and dropping the rest:\
  `### Проблема` — what hurts today, from the person's point of view.\
  `### Текущее состояние` — how it behaves now, only where that is needed to see the problem.\
  `### Решение` — what we do about it, in one or two sentences per idea.\
  `### Как будет` — what a person will see or be able to do once the plan is carried out.

  Inside each subsection: short paragraphs of one to three sentences, a blank line whenever a new thought starts,
  and bullet lists for any enumeration. One long unbroken paragraph is a defect — the reader must be able to scan
  the block, not decipher it.

  Nothing technical belongs in `## Суть`: no file paths, no function, field or flag names, no protocol,
  specification or standard names, no abbreviation left unexpanded. If a term truly cannot be avoided, explain it in
  plain words in the same sentence. The test to apply: a reader must be able to decide whether this plan is worth
  doing without opening a single source file.

  The register to aim for: "Сегодня человек нажимает кнопку прямо в карточке, но бот об этом не узнаёт. На
  следующий вопрос он отвечает по устаревшей картине и уверенно описывает то, чего уже нет." Not one file name in
  it, and it still says exactly what changes.
- **The note to the executor lives under `## Исполнителю (LLM)`**, immediately after `## Суть`. It carries the
  standing instructions for whoever carries the plan out — ticking the checklist, asking when a fork is not
  covered, and anything else the executor must keep in mind for the whole run.
- **Always include a checklist** of implementation stages, each item a `- [ ]` checkbox grouped by stage.
- **Tell the executor to tick the boxes as it goes.** Every plan must carry an explicit instruction near the
  top that the executor (CLI agent or human) marks each checklist item `- [x]` in this same file the moment that
  item is genuinely done — so the document always reflects real progress, not intent. Make this a standing note,
  not a per-item reminder.
- **The last stage is always documentation update** — reflect the changes in the docs (see "Updating documentation").
- **Write in the target state, not as a transition.** State decisions as "We do it this way!", never as
  before/after. When a decision is "remove `search` completely", write the schema already without `search` —
  do NOT write "the `search` flag is now removed" or any "moved from X to Y" phrasing. No was/became wording
  inside the plan; the plan describes only the final state.
