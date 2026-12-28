# AI use log

Required by the methodological guidelines (§3.2) and the MTR rules: tool, purpose, parts of the work, key prompts, and how each author checked the result.

## 1. Where AI was used

| Dates          | Tool, model                        | Stage                       | What was prepared with AI                                                                                                          | Where the result is                                                                                              |
| -------------- | ---------------------------------- | --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| 23–24 Oct 2026 | Copilot                            | Approbation (pre-defence 1) | Drafts of part of docs, Structure of the project created and edited                                                                | `docs/project-proposal/`, `docs/technology-comparison/`, `docs/architecture/`, `docs/diagrams/`, `docs/testing/` |
| 26–27 Dec 2026 | Claude Code, model Claude Opus 5.6 | MTR prototype               | Drafts of readme files, ideas and improvements discussed using AI and ways to realize it using technologies chosen in Approbation. | `README.md`                                                                                                      |

### AI use as described by the members

Wording taken from the "Use of AI in my part" rows of the members' MTR reports. It adds to the table above and does not replace it: the first version of the MVP code in all three parts was generated with Claude.

| Area                 | Member's description                                 | Related entry in the table above                                                     |
| -------------------- | ---------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Project structure    | "Creating the structure of the project and editing." | 23-24 Oct 2026: MVP scope, repository structure, division of the code                |
| Project improvements | "Suggest project improvements and discussing."       | 26–27 Dec 2026: comparison with the guidelines, MVP scope                            |
| Synthetic data       | "Creating synthetic dataset."                        | 19 Dec 2026: generator and dataset; 27 Dec 2026: rounding fix and demonstration file |

## 2. Data given to the tool

- All student records in the application, tests and demonstration files are synthetic (generated; no real students).
- Project documents shared with the tool contained the names of the team members and the supervisor and the university's methodological guidelines.

## 3. Checks done when the MVP code was generated (27 Dec 2026)

`npm test` (34 tests passed), `npm run lint`, `npm run build`, the core scenario run in a browser for all three roles, a clean installation from an empty database.
