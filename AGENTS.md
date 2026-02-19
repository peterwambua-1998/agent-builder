# Repository Guidelines

This is a multi-app NestJS monorepo. Use this guide to navigate structure, run tasks, and contribute consistently.

## Project Structure & Module Organization
- Apps: `apps/<app>/src` (e.g., `apps/inventory`, `apps/workshifts`, `apps/knowledge-base`). Each has its own `main.ts`, controllers, and e2e tests under `apps/<app>/test`.
- Shared library: `libs/common` for DTOs, interfaces, and health module used across apps.
- Build output: `dist/` per app/lib. Static/uploads: `uploads/`.
- Config: `nest-cli.json`, `tsconfig*.json`, `.env` (use `.env.example` as baseline).

## Build, Test, and Development Commands
- Install deps: `pnpm install` (preferred) or `npm ci`.
- Run an app: `pnpm start <app>` (e.g., `pnpm start inventory`).
- Dev with reload: `pnpm start:dev <app>`.
- Build: `pnpm build` for all, or `pnpm build <app>` per app.
- Unit tests: `pnpm test` or `pnpm test <app>`.
- E2E tests per app: `pnpm test:e2e <app>` (uses `apps/<app>/test/jest-e2e.json`).

## Coding Style & Naming Conventions
- TypeScript strict, 2-space indent. Follow NestJS conventions: `*.controller.ts`, `*.service.ts`, modules as `*.module.ts`.
- DTOs end with `.dto.ts`; interfaces with `.interface.ts` in `libs/common/`.
- Lint/format: run `pnpm lint` and `pnpm format` (Prettier config in `.prettierrc`, ESLint in `eslint.config.mjs`).

## Testing Guidelines
- Prefer unit tests alongside source (e.g., `workshifts.controller.spec.ts`).
- E2E tests live in `apps/<app>/test` and target the compiled app.
- Aim for meaningful coverage on controllers/services; mock external IO.
- Run `pnpm test` locally and ensure e2e passes for changed apps.

## Commit & Pull Request Guidelines
- Commits: concise, imperative subject (e.g., "inventory: add stock sync service"). Group logical changes; avoid noisy diffs.
- PRs: include summary, affected apps, linked issues, and test notes. Add screenshots or curl examples for API changes.
- Keep changes scoped per app/lib; update docs if routes or DTOs change.

## Security & Configuration Tips
- Never commit secrets; copy `.env.example` to `.env` locally. Document new env vars in `.env.example`.
- Validate inputs with DTOs and class-validator; avoid leaking stack traces in responses.

## Agent-Specific Instructions
- When editing files, respect this guide across the entire repo. Changes under `libs/common` may impact all apps—run builds and tests for dependents.

