# Licensing

NextPart is released under the **GNU Affero General Public License v3.0 or later** (AGPL-3.0-or-later). The legal text is in [`LICENSE`](LICENSE).

Copyright (c) 2026 Arsalan.

This matches **Gatekeeper**, his other open-source project. AGPL is a copyleft licence with a network clause: if someone runs a modified NextPart as a public service, they must offer the corresponding source to its users. That keeps hosted forks honest without stopping him, as the sole author, from using the code in his own products.

## Why AGPL (default)

- Same licence as Gatekeeper, so his public work tells one story.
- NextPart is a hosted web app. MIT/Apache alone would let a closed hosted fork take improvements and give nothing back.
- For a name-building launch, "open source, AGPL" is a clear and reputable stance.

## MIT alternative

If he prefers **MIT** (or Apache-2.0) instead, do it **before** accepting third-party contributions, and replace `LICENSE` plus the README badge in one commit.

MIT is the better default only if the main goal is "people drop this module into anything, including a closed CreatorOps, with zero friction." It does not require hosted forks to publish source.

He can also start AGPL and later offer a commercial licence for CreatorOps customers. That is a policy decision, not an MVP task.

## CreatorOps later

NextPart will be merged into CreatorOps as a feature. As **sole copyright holder**, Arsalan can relicense his own code (for example, keep this repo AGPL and use a different licence for a proprietary host, or dual-licence).

If **other people** contribute and he wants the option to relicense or to ship a closed module:

- Decide contributor terms first (a short DCO at minimum, or a CLA if he wants relicensing rights).
- Do not merge outside PRs until that is written.
- Keep domain code in `src/modules/*` so the merge is a module move, not a rewrite.

Agents must not change the licence, add a CLA, or dual-licence the repo unless he explicitly asks.

## Dependencies

Prefer dependencies licensed MIT, BSD, ISC or Apache-2.0. Do not add a dependency that cannot be combined with an AGPL-3.0 application. Do not copy substantial third-party code without preserving its licence notices.
