# Shared AI Coding Skills

This folder is a portable skills library for the project. It keeps the source repositories and installation commands for the 29-plugin guide in one place, while allowing Claude Code, Codex, and Antigravity to use the same project-level instructions.

## Layout

- `manifest.json` — source repositories and install commands from the guide.
- `install-skills.ps1` — optional installer that clones selected official repositories into `vendor/`.
- `adapters/CLAUDE.md` — Claude Code project instructions.
- `adapters/AGENTS.md` — Codex project instructions.
- `adapters/GEMINI.md` — Antigravity/Gemini project instructions.
- `vendor/` — downloaded third-party repositories; do not edit these files directly.

## Recommended use

Do not install all 29 at once. Start with the few relevant to this project because overlapping instruction systems can conflict and increase context usage. The manifest is the source of truth; run the installer with an explicit `-Include` list.

Example from PowerShell:

```powershell
.\skills\install-skills.ps1 -Include superpowers,agent-skills,ui-ux-pro-max-skill
```

Review each repository's license, README, recent activity, and install instructions before enabling it in an AI client.

## Client integration

Keep the shared project rules in the repository root as `CLAUDE.md`, `AGENTS.md`, and `GEMINI.md` (or link/copy the adapter files there). Claude Code reads `CLAUDE.md`; Codex reads `AGENTS.md`; Antigravity/Gemini can use `GEMINI.md` or the project rules setting. These adapters intentionally point back to `skills/` rather than duplicating every third-party skill.
