# Project Rules: kp-exam-prep

## Overview
A tutoring and mock exam web app for the Thai Civil Service Exam (สอบ ก.พ.).
Static SPA, no backend, hosted on GitHub Pages. Target users are Thai exam candidates.

## Language Policy (CRITICAL)
- All user-facing text (UI, lessons, questions, explanations) MUST be natural, formal Thai.
  Write it natively in Thai; never produce translated-sounding Thai.
- Keep official Thai terms verbatim: subject names, law titles, section numbers
  (e.g. "พ.ร.บ.ระเบียบบริหารราชการแผ่นดิน พ.ศ. 2534 มาตรา 3/1").
- Code, identifiers, comments, commit messages, and technical docs: English.
- README: Thai first, followed by an English summary.

## Tech Stack (do not change without asking)
- Vite + React + TypeScript (strict mode)
- Tailwind CSS + shadcn/ui (Radix primitives)
- React Router with HashRouter (GitHub Pages compatible)
- Zustand for app state; IndexedDB via Dexie for user progress
- Zod for content schema validation
- vite-plugin-pwa for offline support
- Vitest (unit) + Playwright (e2e); ESLint + Prettier
- Thai font: IBM Plex Sans Thai or Noto Sans Thai

## Content Rules
- Every question MUST be original. Never copy from commercial books or tutoring sites.
- Every question MUST include an explanation that teaches the reasoning, not just the answer.
- Law questions MUST cite law title, year, and section, and start with
  reviewStatus "needs-review" until verified by a fact-checker.
- All content MUST pass the Zod schema and `npm run validate:content`.
- Exam format (item counts, scores, time limits, pass criteria) lives in config files.
  Never hardcode it in components.

## Architecture Rules
- "Exam Pack" plugin architecture: ภาค ก. is the first pack. ภาค ข. packs must be addable
  without modifying core code.
- Mobile-first. Meet WCAG 2.1 AA basics.
- Every new feature ships with tests.

## Definition of Done
- `npm run lint && npm run test && npm run validate:content && npm run build` all pass.
- Conventional Commits (feat:, fix:, content:, docs:, chore:, test:).