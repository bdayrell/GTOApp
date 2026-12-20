import { join, sep } from 'node:path'
import type { Plugin } from 'vite'
import { lerDados } from './ler-dados.ts'

const ID = 'virtual:dados'
const RESOLVIDO = '\0' + ID

/** Embute os YAML de data/ no JavaScript do site, como o módulo `virtual:dados`. */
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
      return `export default ${JSON.stringify(lerDados(raiz))}`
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
