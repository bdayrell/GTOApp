import { defineConfig } from 'vitest/config'
import { pluginDados } from './build/plugin-dados.ts'

export default defineConfig({
  // Caminhos relativos: o site funciona em https://<usuario>.github.io/<repositorio>/
  base: './',
  plugins: [pluginDados()],
  test: { include: ['tests/{domain,data,storage}/**/*.test.ts'] },
})
