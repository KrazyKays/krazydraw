/// <reference types="vitest/config" />
import { execSync } from 'node:child_process';
import { defineConfig } from 'vite';

// Version affichée dans le jeu : hash court du commit (le propriétaire n'a pas de console sur téléphone).
function commitCourt(): string {
  try {
    return execSync('git rev-parse --short HEAD').toString().trim();
  } catch {
    return process.env.GITHUB_SHA?.slice(0, 7) ?? 'dev';
  }
}

export default defineConfig({
  base: '/krazydraw/',
  define: {
    __APP_VERSION__: JSON.stringify(commitCourt()),
  },
  // tests/e2e/ appartient à Playwright.
  test: { include: ['tests/**/*.test.ts'] },
});
