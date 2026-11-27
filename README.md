# pi-extensions

Personal all-in-one Pi extensions package.

## Features

- **Custom Claude Code-style UI Chrome (`polish-chrome.ts`)**:
  - Terracotta (`#D97757`) prompt (`❯`) and reply (`●`) accents
  - Smooth wave + pulse shimmer verbs while waiting
  - Custom spinner and responsive layout
- **Tool Folding & Colored Diffs (`tools.ts`)**:
  - Tool calls automatically fold into concise summaries
  - Edits displayed with colored syntax-highlighted diffs
  - Expand/collapse details via click or `Ctrl+O`
- **Compact Footer (`compact-footer.ts`)**:
  - Color-coded project, context usage, model, and thinking level
  - Shows the five-hour Codex usage and reset countdown when Orca provides a matching local account snapshot; otherwise shows `5h —`

## Installation

On any machine with Pi installed:

```bash
pi install git:github.com/bradhjjo/pi-extensions
```

Or using HTTPS URL:
```bash
pi install https://github.com/bradhjjo/pi-extensions
```

No manual `settings.json` tweaks needed! Pi will automatically clone the repository and install its dependencies (`shiki`, `diff`).

## Updating

```bash
pi update --extensions
```

## Credits

`tools.ts` is based on [`pi-polish`](https://github.com/pringled/pi-extensions/tree/main/packages/pi-polish) by Thomas van Dongen ([MIT License](https://github.com/pringled/pi-extensions/blob/main/packages/pi-polish/LICENSE)).
