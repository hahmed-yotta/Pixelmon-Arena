---
description: Project workflow rule — always plan first and wait for explicit user approval before editing or pushing game files.
---

# Plan-First, Wait-for-Approval Workflow

1. **Always add issues, bugs, and change requests to the active implementation plan first.**
   - When the user reports a bug, visual issue, balance tweak, or feature idea, inspect the codebase read-only if needed, then record the root cause and proposed fix in the active implementation plan artifact.
2. **Never edit game files or push to GitHub without explicit user go-ahead.**
   - Do not modify `index.html`, `styles.css`, `js/*`, or `assets/*`, and do not commit or push changes to `origin main`, until the user explicitly approves the plan or gives the go-ahead to implement.
