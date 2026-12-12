# Contributing to `kp-exam-prep` (พร้อมสอบ ก.พ.)

Thank you for helping make Civil Service Exam prep accessible, accurate, and stress-free!

## Content Policy (Critical)

1. **100% Original Content:** Never copy questions, passages, or explanations from commercial books, tutoring centers, or leaked exams.
2. **Natural, Formal Thai:** Write all user-facing Thai content natively—never translated-sounding prose. Preserve official Thai terminology verbatim (e.g., `พ.ร.บ.ระเบียบบริหารราชการแผ่นดิน พ.ศ. 2534 มาตรา 3/1`).
3. **Pedagogical Explanations:** Every question's `explanation` must teach *how* to solve or reason through the problem, not merely state the answer.
4. **Law Citations & Review Status:** Every law question MUST cite the exact law title, year, and section in `references[]`, and MUST start with `"reviewStatus": "needs-review"` until a qualified reviewer verifies it against current legislation.
5. **Validation Gate:** Always run `npm run validate:content` before opening a PR.

## Development Workflow

```bash
npm install
npm run dev
```

Before submitting a Pull Request, make sure the full Definition of Done passes:

```bash
npm run lint
npm run test
npm run validate:content
npm run build
```

## Commit Convention

Use [Conventional Commits](https://www.conventionalcommits.org/):
- `feat:` new feature
- `fix:` bug fix
- `content:` new/updated lessons, questions, flashcards, or packs
- `test:` unit or E2E tests
- `docs:` documentation updates
- `chore:` tooling, CI, or config changes
