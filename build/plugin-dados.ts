import { join, sep } from 'node:path'
import type { Plugin } from 'vite'
import { lerConfig } from '../src/domain/config.ts'
import { lerJornada } from '../src/domain/jornada.ts'
import { carregarSpots } from '../src/domain/spot.ts'
import { lerDados } from './ler-dados.ts'

const ID = 'virtual:dados'
const RESOLVIDO = '\0' + ID

/** Valida e embute os YAML de data/ no JavaScript do site, como o módulo `virtual:dados`. */
export function pluginDados(): Plugin {
  let raiz = process.cwd()
  return {
    name: 'dados-yaml',
    configResolved(config) {
      raiz = config.root
    },
    resolveId: (id) => (id === ID ? RESOLVIDO : undefined),
    load(id) {
      if (id !== RESOLVIDO) return
      // SPOTS_DOS_TESTES: os testes de tela usam uma cópia fixa dos spots (playwright.config.ts).
      const dados = lerDados(raiz, process.env.SPOTS_DOS_TESTES)
      // Range errado interrompe o build (e aparece na tela no `npm run dev`).
      lerConfig(dados.config)
      lerJornada(dados.jornada)
      carregarSpots(dados.spots)
      return `export default ${JSON.stringify(dados)}`
    },
    configureServer(server) {
      const pasta = join(raiz, 'data') + sep
      server.watcher.add(pasta)
      server.watcher.on('all', (_evento, arquivo) => {
        if (!arquivo.startsWith(pasta)) return
        const modulo = server.moduleGraph.getModuleById(RESOLVIDO)
        if (modulo) server.moduleGraph.invalidateModule(modulo)
        server.ws.send({ type: 'full-reload' })
      })
    },
  }
}
