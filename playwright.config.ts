import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'tests/e2e',
  // Cada teste abre um navegador limpo, então podem rodar ao mesmo tempo.
  fullyParallel: true,
  use: {
    baseURL: 'http://localhost:4173',
    viewport: { width: 360, height: 740 },
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 2,
    locale: 'pt-BR',
  },
  webServer: [
    // Os testes de fluxo usam uma cópia fixa de três spots: mudar um range seu não os quebra.
    {
      command: 'npx vite build --outDir dist-testes && npx vite preview --outDir dist-testes --port 4173 --strictPort --bypass-lock',
      env: { SPOTS_DOS_TESTES: 'tests/e2e/spots' },
      url: 'http://localhost:4173',
      reuseExistingServer: false,
    },
    // conteudo.spec.ts abre os spots de verdade, os de data/spots.
    {
      command: 'npm run build && npm run preview -- --port 4174 --strictPort --bypass-lock',
      url: 'http://localhost:4174',
      reuseExistingServer: false,
    },
  ],
})
