# pi-extensions

Personal Pi extensions collection.

## Included Extensions

- **`polish-chrome.ts`**: Claude Code-style UI chrome for Pi
  - Terracotta (`#D97757`) prompt (`❯`) and reply (`●`) accents
  - Smooth wave + pulse shimmer verbs while waiting
  - Custom spinner and responsive layout

## Installation

```bash
pi install git:github.com/bradhjjo/pi-extensions
```

Or using HTTPS URL:
```bash
pi install https://github.com/bradhjjo/pi-extensions
```

## Using with `pi-polish`

If you are using [`pi-polish`](https://github.com/pringled/pi-extensions/tree/main/packages/pi-polish) for tool call folding and color diffs, make sure to disable its default `chrome.ts` in your `~/.pi/agent/settings.json`:

```json
{
  "packages": [
    {
      "source": "npm:pi-polish",
      "extensions": [
        "extensions/*.ts",
        "!extensions/chrome.ts"
      ]
    },
    "git:github.com/bradhjjo/pi-extensions"
  ]
}
```
