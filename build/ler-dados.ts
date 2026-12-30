import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { parse } from 'yaml'

export interface DadosBrutos {
  config: unknown
  jornada: unknown
  spots: { arquivo: string; conteudo: unknown }[]
}

function lerYaml(caminho: string, nome: string): unknown {
  try {
    return parse(readFileSync(caminho, 'utf8'))
  } catch (e) {
    throw new Error(`${nome}: YAML inválido. ${(e as Error).message}`)
  }
}

/** Lê data/config.yaml, data/jornada.yaml e todos os spots da pasta (data/spots, fora dos testes de tela), em ordem alfabética. */
export function lerDados(raiz: string, pasta = 'data/spots'): DadosBrutos {
  const pastaSpots = join(raiz, pasta)
  const arquivos = readdirSync(pastaSpots).filter((f) => /\.ya?ml$/.test(f)).sort()
  return {
    config: lerYaml(join(raiz, 'data/config.yaml'), 'data/config.yaml'),
    jornada: lerYaml(join(raiz, 'data/jornada.yaml'), 'data/jornada.yaml'),
    spots: arquivos.map((arquivo) => ({
      arquivo,
      conteudo: lerYaml(join(pastaSpots, arquivo), `${pasta}/${arquivo}`),
    })),
  }
}
