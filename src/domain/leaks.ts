import { maosAteNivel } from './borda.ts'
import { nosSpots, queContam } from './contas.ts'
import { DIFICULDADE_PADRAO } from './dificuldade.ts'
import { familiaDaMao, maosDaFamilia, type Familia } from './familias.ts'
import { TODAS_AS_MAOS, numeroDeCombos, type Mao } from './maos.ts'
import type { Decisao } from './pontuacao.ts'
import type { SessaoSalva } from './progresso.ts'
import { direcaoDoErro, type Direcao } from './relatorio.ts'
import { acaoDominante } from './simplificacao.ts'
import { chegadaDe, type SpotDeTreino } from './spot-de-treino.ts'
import type { IdAcao } from './spot.ts'
import type { Taxa } from './tendencia.ts'

/**
 * Limites da seção 6 de docs/decisoes.md. São palpites, para calibrar com o uso.
 * Uma chance é uma mão em que aquele erro era possível.
 */
const CHANCES_PARA_ABRIR = 15
const ERROS_PARA_ABRIR = 3
const CHANCES_PARA_FECHAR = 10
export const ACERTOS_PARA_FECHAR = 9
const DIAS_PARA_FECHAR = 2

/** Quantas mãos tem o estudo que o botão "Estudar" abre. */
export const MAOS_DO_ESTUDO_DE_LEAK = 15

/** Família de mãos + lado + spot. */
export interface Leak {
  spot: string
  familia: Familia
  direcao: Direcao
  /** Erros nas últimas 15 chances. */
  recente: Taxa
  /** De 0 a 9: os acertos que já valem para fechar. Errar volta a barra para trás. */
  acertos: number
  /** Os 9 acertos já estão lá, mas todos no mesmo dia. */
  faltaOutroDia: boolean
  /** Erros esperados a cada 100 mãos do baralho neste spot. É a ordem da lista. */
  errosPor100: number
  /** A mão mais errada. */
  pior: Mao
  /** Mãos do estudo deste leak: a família perto da borda, dos dois lados. */
  estudar: Mao[]
}

export interface LeakFechado extends Pick<Leak, 'spot' | 'familia' | 'direcao'> {
  /** Quando saiu da lista. */
  em: number
}

const DIRECOES: Direcao[] = ['tight', 'loose', 'passive', 'aggressive']
/** Em que mãos do range cada erro pode acontecer. */
const ERRO_POSSIVEL: Record<Direcao, (esperada: IdAcao) => boolean> = {
  tight: (e) => e !== 'fold',
  loose: (e) => e === 'fold',
  passive: (e) => e === 'raise',
  aggressive: (e) => e === 'call',
}

const errouPara = (d: Decisao, direcao: Direcao) => d.nota === 'erro' && direcaoDoErro(d.acao, d.esperada) === direcao

function taxa(decisoes: Decisao[], direcao: Direcao): Taxa {
  const erros = decisoes.filter((d) => errouPara(d, direcao)).length
  return { erros, maos: decisoes.length, parcela: decisoes.length ? erros / decisoes.length : 0 }
}

/** Os acertos do fim da lista que cabem nas últimas 10 chances com um erro só. */
function acertosParaFechar(chances: Decisao[], direcao: Direcao): Decisao[] {
  const acertos: Decisao[] = []
  let erros = 0
  for (const d of chances.slice(-CHANCES_PARA_FECHAR).reverse()) {
    if (!errouPara(d, direcao)) acertos.push(d)
    else if (++erros > CHANCES_PARA_FECHAR - ACERTOS_PARA_FECHAR) break
  }
  return acertos
}

const diasDiferentes = (ds: Decisao[]) => new Set(ds.map((d) => new Date(d.em).setHours(0, 0, 0, 0))).size

/** Percorre as chances em ordem: 3 erros em 15 abrem; 9 acertos em 10, em 2 dias, fecham e a conta recomeça. */
function historiaDoLeak(chances: Decisao[], direcao: Direcao): { aberto: Decisao[] | null; fechadoEm: number | null } {
  let desde: Decisao[] = []
  let aberto = false
  let fechadoEm: number | null = null
  for (const d of chances) {
    desde.push(d)
    if (!aberto) aberto = taxa(desde.slice(-CHANCES_PARA_ABRIR), direcao).erros >= ERROS_PARA_ABRIR
    if (!aberto) continue
    const acertos = acertosParaFechar(desde, direcao)
    if (acertos.length < ACERTOS_PARA_FECHAR || diasDiferentes(acertos) < DIAS_PARA_FECHAR) continue
    aberto = false
    desde = []
    fechadoEm = d.em
  }
  return { aberto: aberto ? desde : null, fechadoEm }
}

function maisErrada(decisoes: Decisao[], direcao: Direcao): Mao {
  const erros = new Map<Mao, number>()
  for (const d of decisoes) if (errouPara(d, direcao)) erros.set(d.mao, (erros.get(d.mao) ?? 0) + 1)
  // No empate, a primeira na ordem da grade.
  return [...erros].sort(([a, n], [b, m]) => m - n || TODAS_AS_MAOS.indexOf(a) - TODAS_AS_MAOS.indexOf(b))[0]![0]
}

function leaksDoSpot(decisoes: Decisao[], spot: SpotDeTreino): { abertos: Leak[]; fechados: LeakFechado[] } {
  const naBorda = new Set(maosAteNivel(spot.niveis, DIFICULDADE_PADRAO))
  const familias = [...new Set(decisoes.map((d) => familiaDaMao(d.mao)))]
  const combosDoSpot = TODAS_AS_MAOS.reduce((s, m) => s + numeroDeCombos(m) * chegadaDe(spot, m), 0)
  const abertos: Leak[] = []
  const fechados: LeakFechado[] = []

  for (const familia of familias) {
    const daFamilia = decisoes.filter((d) => familiaDaMao(d.mao) === familia)
    for (const direcao of DIRECOES) {
      const { aberto, fechadoEm } = historiaDoLeak(daFamilia.filter((d) => ERRO_POSSIVEL[direcao](d.esperada)), direcao)
      if (!aberto) {
        if (fechadoEm !== null) fechados.push({ spot: spot.id, familia, direcao, em: fechadoEm })
        continue
      }
      const maos = maosDaFamilia(familia).filter((m) => chegadaDe(spot, m) > 0)
      const perto = maos.filter((m) => naBorda.has(m))
      const combos = perto
        .filter((m) => ERRO_POSSIVEL[direcao](acaoDominante(spot.simples[m]!)))
        .reduce((s, m) => s + numeroDeCombos(m) * chegadaDe(spot, m), 0)
      const recente = taxa(aberto.slice(-CHANCES_PARA_ABRIR), direcao)
      const acertos = Math.min(ACERTOS_PARA_FECHAR, acertosParaFechar(aberto, direcao).length)
      abertos.push({
        spot: spot.id,
        familia,
        direcao,
        recente,
        acertos,
        faltaOutroDia: acertos === ACERTOS_PARA_FECHAR,
        errosPor100: (recente.parcela * combos * 100) / combosDoSpot,
        pior: maisErrada(aberto, direcao),
        // Família longe da borda (sessões antigas do modo fácil): estuda a família toda.
        estudar: perto.length > 0 ? perto : maos,
      })
    }
  }
  return { abertos, fechados }
}

/**
 * "O que corrigir primeiro" (seção 6 de docs/decisoes.md): só contas, sem IA.
 * Recebe o histórico inteiro, e não um período: um leak só sai quando você mostra que o corrigiu.
 */
export function leaks(sessoes: SessaoSalva[], spots: SpotDeTreino[]): { abertos: Leak[]; fechados: LeakFechado[] } {
  const decisoes = nosSpots(queContam(sessoes), spots)
    .flatMap((s) => s.decisoes)
    .sort((a, b) => a.em - b.em)
  const porSpot = spots.map((spot) => leaksDoSpot(decisoes.filter((d) => d.spot === spot.id), spot))
  return {
    abertos: porSpot
      .flatMap((x) => x.abertos)
      .sort(
        (a, b) =>
          b.errosPor100 - a.errosPor100 ||
          b.recente.parcela - a.recente.parcela ||
          b.recente.erros - a.recente.erros ||
          `${a.spot}/${a.familia}/${a.direcao}`.localeCompare(`${b.spot}/${b.familia}/${b.direcao}`),
      ),
    fechados: porSpot.flatMap((x) => x.fechados).sort((a, b) => b.em - a.em),
  }
}

export function fraseDoLeak({ familia, direcao }: Pick<Leak, 'familia' | 'direcao'>): string {
  if (direcao === 'tight') return `Você folda ${familia} demais`
  if (direcao === 'loose') return `Você joga ${familia} demais`
  return direcao === 'passive' ? `Você só paga com ${familia}` : `Você aumenta ${familia} demais`
}
