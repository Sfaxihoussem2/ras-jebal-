# Claude Code project adapter

Use `skills/manifest.json` as the registry for the 29-plugin guide. Load only the skill or vendor repository relevant to the current task; do not activate the whole catalog by default.

Before installing or executing a third-party repository:

1. Read its README and license.
2. Confirm the repository and command match the manifest.
3. Inspect scripts before running them.
4. Keep downloaded repositories under `skills/vendor/`.
5. Never expose credentials, tokens, private files, or destructive commands without explicit confirmation.

Prefer the project's own `CLAUDE.md` rules over generic vendor guidance when they conflict. For architecture or code changes, inspect the repository first, make the smallest change, run targeted tests, and report what was verified.
