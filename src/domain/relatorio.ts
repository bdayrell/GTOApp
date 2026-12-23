import { TODAS_AS_MAOS, type Mao } from './maos.ts'
import type { Decisao } from './pontuacao.ts'
import type { SpotDeTreino } from './spot-de-treino.ts'
import { nomeDaAcao, type IdAcao } from './spot.ts'
import { tendencia, type Tendencia } from './tendencia.ts'

export type Direcao = 'tight' | 'loose' | 'passive' | 'aggressive'
export type Motivo = 'grosseiro' | 'marginal' | 'lento'

export interface ErrosNaDirecao {
  direcao: Direcao
  quantidade: number
  /** O caso mais comum, como "fold com mão de call". */
  exemplo: string
}

export interface RelatorioDoSpot {
  spot: string
  nome: string
  maos: number
  acertos: number
  erros: number
  direcoes: ErrosNaDirecao[]
  frase: string
  tendencia: Tendencia
}

export interface MaoParaEstudar {
  spot: string
  mao: Mao
  motivo: Motivo
  vezes: number
  erros: number
  acoesErradas: IdAcao[]
  /** Tempo do acerto mais lento. */
  ms: number
}

export interface Placar {
  maos: number
  acertos: number
  erros: number
  errosGrosseiros: number
  /** De 0 a 1. */
  parcelaDeAcertos: number
  tempoMedioMs: number
}

export interface Relatorio extends Placar {
  porSpot: RelatorioDoSpot[]
  estudar: MaoParaEstudar[]
}

/** Para que lado foi o erro, comparando com a ação dominante do range (decisões, seção 6 e C3). */
export function direcaoDoErro(acao: IdAcao, esperada: IdAcao): Direcao {
  if (acao === 'fold') return 'tight'
  if (esperada === 'fold') return 'loose'
  return acao === 'call' ? 'passive' : 'aggressive'
}

const ehErro = (d: Decisao) => d.nota === 'erro'

export function placar(decisoes: Decisao[]): Placar {
  const maos = decisoes.length
  const erros = decisoes.filter(ehErro).length
  const tempo = decisoes.reduce((s, d) => s + d.ms, 0)
  return {
    maos,
    acertos: maos - erros,
    erros,
    errosGrosseiros: decisoes.filter((d) => d.gravidade === 'grosseiro').length,
    parcelaDeAcertos: maos ? (maos - erros) / maos : 0,
    tempoMedioMs: maos ? tempo / maos : 0,
  }
}

/** Agrupa mantendo a ordem em que cada chave apareceu. */
function agrupar<T>(itens: T[], chave: (t: T) => string): T[][] {
  const grupos = new Map<string, T[]>()
  for (const item of itens) {
    const grupo = grupos.get(chave(item))
    if (grupo) grupo.push(item)
    else grupos.set(chave(item), [item])
  }
  return [...grupos.values()]
}

const maiorPrimeiro = <T>(grupos: T[][]): T[][] => grupos.sort((a, b) => b.length - a.length)

function direcoesDosErros(spot: SpotDeTreino, erros: Decisao[]): ErrosNaDirecao[] {
  return maiorPrimeiro(agrupar(erros, (d) => direcaoDoErro(d.acao, d.esperada))).map((grupo) => {
    const tipico = maiorPrimeiro(agrupar(grupo, (d) => `${d.acao}/${d.esperada}`))[0]![0]!
    return {
      direcao: direcaoDoErro(tipico.acao, tipico.esperada),
      quantidade: grupo.length,
      exemplo: `${nomeDaAcao(spot, tipico.acao)} com mão de ${nomeDaAcao(spot, tipico.esperada)}`,
    }
  })
}

function frase(nome: string, erros: number, direcoes: ErrosNaDirecao[]): string {
  if (erros === 0) return `${nome}: nenhum erro`
  const principais = direcoes.filter((d) => d.quantidade === direcoes[0]!.quantidade)
  if (erros === 1) return `${nome}: o único erro foi ${principais[0]!.direcao} (${principais[0]!.exemplo})`
  const partes = principais.map((d, i) => {
    const quantos = i === 0 ? `${d.quantidade} de ${erros} erros` : `${d.quantidade}`
    const verbo = `${d.quantidade === 1 ? 'foi' : 'foram'} ${d.direcao}`
    return `${quantos} ${verbo} (${d.exemplo})`
  })
  const texto = partes.length === 1 ? partes[0] : `${partes.slice(0, -1).join(', ')} e ${partes.at(-1)}`
  return `${nome}: ${texto}`
}

const ORDEM: Motivo[] = ['grosseiro', 'marginal', 'lento']

function maosParaEstudar(decisoes: Decisao[]): MaoParaEstudar[] {
  return agrupar(decisoes, (d) => `${d.spot}/${d.mao}`)
    .filter((grupo) => grupo.some((d) => ehErro(d) || d.lento))
    .map((grupo): MaoParaEstudar => {
      const erros = grupo.filter(ehErro)
      const motivo = erros.some((d) => d.gravidade === 'grosseiro') ? 'grosseiro' : erros.length > 0 ? 'marginal' : 'lento'
      return {
        spot: grupo[0]!.spot,
        mao: grupo[0]!.mao,
        motivo,
        vezes: grupo.length,
        erros: erros.length,
        acoesErradas: [...new Set(erros.map((d) => d.acao))],
        ms: Math.max(0, ...grupo.filter((d) => d.lento).map((d) => d.ms)),
      }
    })
    .sort(
      (a, b) =>
        ORDEM.indexOf(a.motivo) - ORDEM.indexOf(b.motivo) ||
        b.erros - a.erros ||
        TODAS_AS_MAOS.indexOf(a.mao) - TODAS_AS_MAOS.indexOf(b.mao),
    )
}

/** Relatório de fim de sessão. Os spots saem na ordem de `spots`. */
export function relatorioDaSessao(decisoes: Decisao[], spots: SpotDeTreino[]): Relatorio {
  const porSpot = spots.flatMap((spot): RelatorioDoSpot[] => {
    const doSpot = decisoes.filter((d) => d.spot === spot.id)
    if (doSpot.length === 0) return []
    const { maos, acertos, erros } = placar(doSpot)
    const direcoes = direcoesDosErros(spot, doSpot.filter(ehErro))
    return [
      {
        spot: spot.id,
        nome: spot.name,
        maos,
        acertos,
        erros,
        direcoes,
        frase: frase(spot.name, erros, direcoes),
        tendencia: tendencia(spot, doSpot),
      },
    ]
  })
  return { ...placar(decisoes), porSpot, estudar: maosParaEstudar(decisoes) }
}
