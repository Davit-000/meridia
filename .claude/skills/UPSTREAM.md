# Pinned skills: upstream sources

These are copies pinned to a commit, not installs that update themselves. To update one: compare it with upstream, copy the new version on purpose, make the changes listed here again, and update the commit. Licence texts are in `LICENSES/`.

The linked skills (`react-router`, `router-query`, `react-start`) come from the installed TanStack packages. pnpm links them on install; `pnpm-workspace.yaml` lists which are allowed.

| Skill             | Upstream           | Commit                                     | Changes                                                                         |
| ----------------- | ------------------ | ------------------------------------------ | ------------------------------------------------------------------------------- |
| `codebase-design` | mattpocock/skills  | `665a2d04a818b88e57e5f535f958794134857c25` | Glossary at `docs/glossary.md`                                                  |
| `tdd`             | same               | same                                       | Glossary at `docs/glossary.md`, decisions at `docs/decisions.md`                |
| `correct`         | backnotprop/pstack | `dc4938dcef15a2b1417cc5457a2e3a5b1bdade37` | none                                                                            |
| `shadcn`          | shadcn-ui/ui       | `b37b8de86abf8da35698ac8a0249118959330ed6` | Project info runs through `pnpm dlx`; evals, agent metadata and images not copied |
