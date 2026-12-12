# Codex project adapter

The shared skills registry is `skills/manifest.json`. Treat entries as optional references, not instructions to install everything. For each task, choose the smallest relevant skill set and read its local documentation from `skills/vendor/` only when needed.

Safety and quality rules:

- Review third-party code and license before execution.
- Do not run install scripts from an untrusted repository without inspection.
- Keep vendor copies in `skills/vendor/` and project-specific rules in this repository.
- Preserve existing architecture and conventions.
- Make focused changes, run relevant tests, and summarize verification.
- Do not print or commit secrets.
