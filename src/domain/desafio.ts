import { temBorda } from './borda.ts'
import { DIFICULDADE_PADRAO, maosDaDificuldade } from './dificuldade.ts'
import { combosDaMao, type Mao } from './maos.ts'
import { acaoDominante } from './simplificacao.ts'
import { umDe, type MaoSorteada, type Sorteador } from './sorteio.ts'
import type { SpotDeTreino } from './spot-de-treino.ts'
import type { IdAcao } from './spot.ts'

/** Tamanho de quem ainda não escolheu, e dos desafios antigos, que não guardavam o total. */
export const MAOS_DO_DESAFIO = 30

/** Foi até o fim. Só desafio inteiro entra em "Acerto por desafio". */
export const foiAteOFim = (s: { decisoes: unknown[]; total?: number | undefined }) => s.decisoes.length >= (s.total ?? MAOS_DO_DESAFIO)

function embaralhar<T>(itens: readonly T[], aleatorio: Sorteador): T[] {
  const r = [...itens]
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(aleatorio() * (i + 1))
    ;[r[i], r[j]] = [r[j]!, r[i]!]
  }
  return r
}

/**
 * Todas as mãos de um desafio: metade de fold e metade de jogo, com call e raise divididos por igual,
 * e o mesmo número de mãos para cada spot. A ordem sai embaralhada para não entregar a resposta.
 */
export function sortearDesafio(spots: SpotDeTreino[], aleatorio: Sorteador, total = MAOS_DO_DESAFIO, n = DIFICULDADE_PADRAO): MaoSorteada[] {
  const semBorda = n === 0 ? [] : spots.filter((s) => !temBorda(s.niveis))
  if (semBorda.length > 0) throw new Error(`${semBorda.map((s) => s.name).join(', ')} não tem borda para o desafio`)

  const maos: MaoSorteada[] = []
  embaralhar(spots, aleatorio).forEach((spot, i) => {
    const faixa = maosDaDificuldade(spot.niveis, n, spot.chegada)
    const daAcao = (id: IdAcao) => faixa.filter((m) => acaoDominante(spot.simples[m]!) === id)
    const folds = daAcao('fold')
    // Só as ações que aparecem na faixa: há spot com call em que nenhuma mão da borda é de call.
    const jogos = [daAcao('call'), daAcao('raise')].filter((l) => l.length > 0)

    const usadas = new Set<Mao>()
    const tirar = (lista: Mao[]) => {
      if (lista.every((m) => usadas.has(m))) for (const m of lista) usadas.delete(m)
      const mao = umDe(lista.filter((m) => !usadas.has(m)), aleatorio)
      usadas.add(mao)
      maos.push({ spot: spot.id, mao, cartas: umDe(combosDaMao(mao), aleatorio) })
    }

    const quantas = Math.floor(total / spots.length) + (i < total % spots.length ? 1 : 0)
    let jogo = 0
    for (let k = 0; k < quantas; k++) {
      // `maos.length` segue contando de um spot para o outro: a metade de fold vale para o desafio inteiro.
      const vezDoFold = maos.length % 2 === 0
      if (jogos.length === 0 || (vezDoFold && folds.length > 0)) tirar(folds)
      else tirar(jogos[jogo++ % jogos.length]!)
    }
  })
  return embaralhar(maos, aleatorio)
}
