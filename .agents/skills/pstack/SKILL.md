---
name: pstack
description: Apply Lauren Tan's Pstack agent engineering workflows to substantial coding tasks in this project. Use for feature work, bugs, design decisions, refactors, performance work, and verification.
---

# Pstack for Medisina

This is a project-local entry skill for the Codex adaptation **Open Pstack 1.22.0**, which tracks Lauren Tan's Pstack 0.15.50. The adapted skill bundle and attribution files are kept in `upstream/`. This entry point does not register a global Codex plugin.

For substantial engineering work:

1. Read the repository's `AGENTS.md` and the relevant architecture, workflow, and product docs.
2. Read `upstream/skills/poteto-mode/SKILL.md` before planning implementation. Then read the specific skill and playbook files it routes to, along with the relevant Codex tool mapping in `upstream/skills/poteto-mode/references/codex-tools.md`.
3. Work from a clear goal and a checkable definition of done. Prefer the smallest complete change and verify behavior on the actual app or API surface.
4. Apply Medisina's privacy, pharmacy, role, API, and mobile performance rules in `AGENTS.md`.
5. Follow the active environment's tool and delegation constraints. Do not assume Cursor-only commands or provider CLIs are installed; do not spawn agents unless the current instructions allow it.
6. Keep the imported `upstream/` content and license notices intact. Put project-specific adaptations in this entry skill or the repository's own guidance.

To use it, ask: **"Use the Pstack workflow for this task: …"**
