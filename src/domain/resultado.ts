import { foiAteOFim } from './desafio.ts'
import { dificuldadeDe } from './dificuldade.ts'
import { soDesafios } from './evolucao.ts'
import { mapaDeErros, type MapaDeErros } from './mapa-de-erros.ts'
import { mira, semVertical, type Mira } from './mira.ts'
import type { Decisao } from './pontuacao.ts'
import { progressoDoSpot, type SessaoSalva } from './progresso.ts'
import { direcaoDoErro, placar, type Direcao, type Placar } from './relatorio.ts'
import type { SpotDeTreino } from './spot-de-treino.ts'

export interface ErroMaisComum {
  /** null = dois tipos de erro empataram. */
  direcao: Direcao | null
  vezes: number
  /** Total de erros da sessão. */
  de: number
}

/**
 * null quando não houve erro. Conta erros, e a mira mede proporção (erros por mão de jogo, ou por mão de fold):
 * quando as duas apontam para lados opostos, nenhum tipo se destacou.
 */
export function erroMaisComum(decisoes: Decisao[], mira: Mira | null = null): ErroMaisComum | null {
  const conta = new Map<Direcao, number>()
  for (const d of decisoes) {
    if (d.nota !== 'erro') continue
    const direcao = direcaoDoErro(d.acao, d.esperada)
    conta.set(direcao, (conta.get(direcao) ?? 0) + 1)
  }
  const [maior, segundo] = [...conta].sort(([, a], [, b]) => b - a)
  if (!maior) return null
  const de = [...conta.values()].reduce((a, b) => a + b, 0)
  const [direcao, vezes] = maior
  const miraDiscorda = mira !== null && ((direcao === 'tight' && mira.x > 0) || (direcao === 'loose' && mira.x < 0))
  return { direcao: vezes === segundo?.[1] || miraDiscorda ? null : direcao, vezes, de }
}

export interface ResultadoDaSessao {
  placar: Placar
  /** Acertos acima do limite de tempo. */
  lentos: number
  /** Spots que apareceram, na ordem de `spots`. */
  spots: SpotDeTreino[]
  /** Foi até o fim. Sempre false em estudo. */
  completo: boolean
  hoje: Mira | null
  /** Desafios anteriores nos mesmos spots e na mesma dificuldade; null se ainda são poucas mãos para uma média. */
  antes: Mira | null
  /** Pontos de acerto acima (ou abaixo, negativo) da média de antes. */
  diferenca: number | null
  /** Só com um spot: cada mapa é de um range. */
  mapa: MapaDeErros | null
}

export function resultadoDaSessao(sessao: SessaoSalva, todas: SessaoSalva[], spots: SpotDeTreino[]): ResultadoDaSessao {
  const jogados = spots.filter((s) => sessao.decisoes.some((d) => d.spot === s.id))
  const versoes = new Map(jogados.map((s) => [s.id, s.version]))
  const anteriores = soDesafios(todas)
    .filter((s) => sessao.modo === 'desafio' && s.id !== sessao.id && s.inicio < sessao.inicio && dificuldadeDe(s) === dificuldadeDe(sessao))
    .flatMap((s) => s.decisoes.filter((d) => versoes.get(d.spot) === d.versao))

  // Com mais de um spot sobram poucas mãos de raise e de call em cada: só tight e loose dizem algo.
  const miraDe = (ds: Decisao[]) => mira({ actions: jogados.length === 1 ? jogados[0]!.actions : [] }, ds)
  const antes = miraDe(anteriores)
  const temMedia = antes !== null && antes.veredito !== null
  const completo = sessao.modo === 'desafio' && foiAteOFim(sessao)
  const placarDeHoje = placar(sessao.decisoes)
  const hoje = miraDe(sessao.decisoes)

  return {
    placar: placarDeHoje,
    lentos: sessao.decisoes.filter((d) => d.lento).length,
    spots: jogados,
    completo,
    hoje,
    // Os dois pontos só se comparam nos mesmos eixos.
    antes: !temMedia ? null : hoje?.faltaVertical ? semVertical(antes) : antes,
    diferenca:
      temMedia && completo ? Math.round((placarDeHoje.parcelaDeAcertos - placar(anteriores).parcelaDeAcertos) * 100) : null,
    mapa: jogados.length === 1 ? mapaDeErros(progressoDoSpot([sessao], jogados[0]!).porMao) : null,
  }
}
