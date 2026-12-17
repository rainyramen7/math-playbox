import { existsSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const rootDir = resolve(__dirname, '../..');

describe('PWA offline configuration', () => {
  it('vite config pins /math-playbox/ base, standalone manifest, and offline Workbox globPatterns', () => {
    const viteConfig = readFileSync(resolve(rootDir, 'vite.config.ts'), 'utf8');
    const indexHtml = readFileSync(resolve(rootDir, 'index.html'), 'utf8');

    expect(viteConfig).toContain("base: '/math-playbox/'");
    expect(viteConfig).toContain("name: 'Math Playbox'");
    expect(viteConfig).toContain("short_name: 'Math Play'");
    expect(viteConfig).toContain("start_url: '/math-playbox/'");
    expect(viteConfig).toContain("scope: '/math-playbox/'");
    expect(viteConfig).toContain("display: 'standalone'");
    expect(viteConfig).toContain('**/*.{js,css,html,svg,png,ico}');

    expect(indexHtml).toContain('apple-mobile-web-app-capable');
    expect(indexHtml).toContain('viewport-fit=cover');
    expect(indexHtml).toContain('/math-playbox/icons/apple-touch-icon.png');
  });

  it('PWA icon assets exist on disk', () => {
    const iconFiles = [
      'public/icons/icon.svg',
      'public/icons/icon-192.png',
      'public/icons/icon-512.png',
      'public/icons/apple-touch-icon.png',
    ];

    for (const relPath of iconFiles) {
      const fullPath = resolve(rootDir, relPath);
      expect(existsSync(fullPath), `${relPath} should exist`).toBe(true);
      expect(statSync(fullPath).size, `${relPath} should be non-empty`).toBeGreaterThan(0);
    }
  });
});
