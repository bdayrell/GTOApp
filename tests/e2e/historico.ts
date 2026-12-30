import type { Page } from '@playwright/test'
import { lerDados } from '../../build/ler-dados.ts'
import { lerConfig } from '../../src/domain/config.ts'
import { sortearDesafio } from '../../src/domain/desafio.ts'
import { familiaDaMao } from '../../src/domain/familias.ts'
import type { Mao } from '../../src/domain/maos.ts'
import { decidir } from '../../src/domain/pontuacao.ts'
import type { ModoDaSessao, PassoVencido, SessaoSalva } from '../../src/domain/progresso.ts'
import { acaoDominante } from '../../src/domain/simplificacao.ts'
import { criarSorteador } from '../../src/domain/sorteio.ts'
import { prepararSpot } from '../../src/domain/spot-de-treino.ts'
import { carregarSpots, type IdAcao } from '../../src/domain/spot.ts'
import { exportar } from '../../src/storage/progresso.ts'

const dados = lerDados(process.cwd(), 'tests/e2e/spots')
const config = lerConfig(dados.config)
export const SPOTS = carregarSpots(dados.spots).map((s) => prepararSpot(s, config))

const DIA = 86_400_000

interface Jogada {
  id: string
  spot: string
  modo?: ModoDaSessao
  haDias?: number
  maos?: number
  rangeAberto?: boolean
  /** O que o jogador faz, sabendo o que o range pede. Sem isto, acerta tudo. */
  joga?: (certa: IdAcao, mao: Mao) => IdAcao
}

/** Uma sessão como o app salvaria, com as mãos sorteadas do range de verdade. */
export function sessaoJogada({ id, spot: idDoSpot, modo = 'desafio', haDias = 1, maos = 30, rangeAberto = false, joga = (certa) => certa }: Jogada): SessaoSalva {
  const spot = SPOTS.find((s) => s.id === idDoSpot)!
  const inicio = Date.now() - haDias * DIA
  const sorteadas = sortearDesafio([spot], criarSorteador([...id].reduce((s, l) => s * 31 + l.charCodeAt(0), 7))).slice(0, maos)
  return {
    id,
    inicio,
    modo,
    decisoes: sorteadas.map(({ mao }, i) =>
      decidir(spot, mao, joga(acaoDominante(spot.simples[mao]!), mao), { ms: 1500, em: inicio + i * 4000, limiteLento: 5, rangeAberto }),
    ),
  }
}

/** Folda sempre que a mão é da família. */
export const foldaA = (familia: string) => (certa: IdAcao, mao: Mao) => (familiaDaMao(mao) === familia ? 'fold' : certa)
export const foldaTudo = (): IdAcao => 'fold'

/** Entra pelo texto que o app antigo salvava: na primeira abertura, o app leva para o banco. */
export async function comHistorico(page: Page, sessoes: SessaoSalva[], passos: PassoVencido[] = []) {
  await page.addInitScript((texto) => {
    if (!localStorage.getItem('treino-preflop')) localStorage.setItem('treino-preflop', texto)
  }, exportar({ sessoes, passos }))
}
