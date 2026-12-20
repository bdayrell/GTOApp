import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { parse } from 'yaml'

export interface DadosBrutos {
  config: unknown
  spots: { arquivo: string; conteudo: unknown }[]
}

function lerYaml(caminho: string, nome: string): unknown {
  try {
    return parse(readFileSync(caminho, 'utf8'))
  } catch (e) {
    throw new Error(`${nome}: YAML inválido. ${(e as Error).message}`)
  }
}

/** Lê data/config.yaml e todos os data/spots/*.yaml, em ordem alfabética. */
export function lerDados(raiz: string): DadosBrutos {
  const pastaSpots = join(raiz, 'data/spots')
  const arquivos = readdirSync(pastaSpots).filter((f) => /\.ya?ml$/.test(f)).sort()
  return {
    config: lerYaml(join(raiz, 'data/config.yaml'), 'data/config.yaml'),
    spots: arquivos.map((arquivo) => ({
      arquivo,
      conteudo: lerYaml(join(pastaSpots, arquivo), `data/spots/${arquivo}`),
    })),
  }
}
