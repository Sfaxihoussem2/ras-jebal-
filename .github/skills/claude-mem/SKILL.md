---
name: claude-mem
description: Use to locate and summarize relevant project context from files and session notes while avoiding unnecessary repetition. À utiliser pour retrouver le contexte utile d’un projet.
---

# Project context retrieval

1. Search project documentation, decisions, and relevant code before asking the user to repeat context.
2. Summarize only information needed for the current task and link its source.
3. Prefer project-local, user-approved notes over assumptions or unrelated conversation history.
4. Do not persist secrets, personal data, or sensitive conversation details.
5. Do not claim cross-session memory or a memory database is available unless the host explicitly provides it.

Source: https://github.com/thedotmack/claude-mem

This entry does not install the upstream memory server, hooks, or cloud sync.
