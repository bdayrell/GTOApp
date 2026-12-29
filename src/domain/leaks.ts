import { maosAteNivel } from './borda.ts'
import { DIFICULDADE_PADRAO } from './dificuldade.ts'
import { antesEAgora, soDesafios } from './evolucao.ts'
import { familiaDaMao, maosDaFamilia, type Familia } from './familias.ts'
import { TODAS_AS_MAOS, numeroDeCombos, type Mao } from './maos.ts'
import { AMOSTRA_MINIMA } from './mira.ts'
import type { Decisao } from './pontuacao.ts'
import type { SessaoSalva } from './progresso.ts'
import { direcaoDoErro, type Direcao } from './relatorio.ts'
import { acaoDominante } from './simplificacao.ts'
import { chegadaDe, type SpotDeTreino } from './spot-de-treino.ts'
import { FOLGA, type IdAcao } from './spot.ts'
import type { Taxa } from './tendencia.ts'

/** Limites da seção 6 de docs/decisoes.md. São palpites, para calibrar com o uso. */
const ERROS_PARA_LEAK = 3
const TAXA_PARA_LEAK = 0.2
const MAOS_PARA_CORRIGIDO = 5
const TAXA_DE_CORRIGIDO = 0.1
const MAOS_PARA_COMPARAR = 4
const DIFERENCA_PARA_COMPARAR = 0.04

/** Quantas mãos tem o estudo que o botão "Estudar" abre. */
export const MAOS_DO_ESTUDO_DE_LEAK = 15

/** Família de mãos + lado + spot. */
export interface Leak {
  spot: string
  familia: Familia
  direcao: Direcao
  /** Erros sobre as mãos em que aquele erro era possível, no período todo. */
  total: Taxa
  antes: Taxa
  agora: Taxa
  /** Erros esperados a cada 100 mãos do baralho neste spot. É a ordem da lista. */
  errosPor100: number
  /** null quando falta mão para comparar ou a diferença é pequena. */
  rumo: 'melhorando' | 'piorando' | null
  poucasMaos: boolean
  /** A mão mais errada. */
  pior: Mao
  /** Mãos do estudo deste leak: a família perto da borda, dos dois lados. */
  estudar: Mao[]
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

const ehLeak = (t: Taxa) => t.erros >= ERROS_PARA_LEAK && t.parcela >= TAXA_PARA_LEAK - FOLGA
const estaCorrigido = (agora: Taxa) => agora.maos >= MAOS_PARA_CORRIGIDO && agora.parcela < TAXA_DE_CORRIGIDO - FOLGA

function compararMetades(antes: Taxa, agora: Taxa): Leak['rumo'] {
  if (Math.min(antes.maos, agora.maos) < MAOS_PARA_COMPARAR) return null
  const diferenca = agora.parcela - antes.parcela
  if (Math.abs(diferenca) <= DIFERENCA_PARA_COMPARAR + FOLGA) return null
  return diferenca < 0 ? 'melhorando' : 'piorando'
}

function maisErrada(decisoes: Decisao[], direcao: Direcao): Mao {
  const erros = new Map<Mao, number>()
  for (const d of decisoes) if (errouPara(d, direcao)) erros.set(d.mao, (erros.get(d.mao) ?? 0) + 1)
  // No empate, a primeira na ordem da grade.
  return [...erros].sort(([a, n], [b, m]) => m - n || TODAS_AS_MAOS.indexOf(a) - TODAS_AS_MAOS.indexOf(b))[0]![0]
}

function leaksDoSpot(desafios: SessaoSalva[], spot: SpotDeTreino): { leak: Leak; corrigido: boolean }[] {
  const naBorda = new Set(maosAteNivel(spot.niveis, DIFICULDADE_PADRAO))
  const familias = [...new Set(TODAS_AS_MAOS.map(familiaDaMao))]
  const combosDoSpot = TODAS_AS_MAOS.reduce((s, m) => s + numeroDeCombos(m) * chegadaDe(spot, m), 0)

  return familias.flatMap((familia) =>
    DIRECOES.flatMap((direcao) => {
      // Só os desafios em que esta família apareceu: as metades comparam mãos que existem.
      const sessoes = desafios
        .map((s) => ({
          ...s,
          decisoes: s.decisoes.filter(
            (d) =>
              d.spot === spot.id &&
              d.versao === spot.version &&
              ERRO_POSSIVEL[direcao](d.esperada) &&
              familiaDaMao(d.mao) === familia,
          ),
        }))
        .filter((s) => s.decisoes.length > 0)
      const todas = sessoes.flatMap((s) => s.decisoes)
      const metades = antesEAgora(sessoes)
      const total = taxa(todas, direcao)
      const antes = taxa(metades.antes.flatMap((s) => s.decisoes), direcao)
      const agora = taxa(metades.agora.flatMap((s) => s.decisoes), direcao)
      if (!ehLeak(total) && !ehLeak(antes)) return []

      const corrigido = estaCorrigido(agora)
      if (!corrigido && !ehLeak(total)) return []

      const daFamilia = maosDaFamilia(familia).filter((m) => chegadaDe(spot, m) > 0)
      const perto = daFamilia.filter((m) => naBorda.has(m))
      const combos = perto
        .filter((m) => ERRO_POSSIVEL[direcao](acaoDominante(spot.simples[m]!)))
        .reduce((s, m) => s + numeroDeCombos(m) * chegadaDe(spot, m), 0)
      const leak: Leak = {
        spot: spot.id,
        familia,
        direcao,
        total,
        antes,
        agora,
        errosPor100: (total.parcela * combos * 100) / combosDoSpot,
        rumo: compararMetades(antes, agora),
        poucasMaos: total.maos < AMOSTRA_MINIMA,
        pior: maisErrada(todas, direcao),
        // Família longe da borda (sessões antigas do modo fácil): estuda a família toda.
        estudar: perto.length > 0 ? perto : daFamilia,
      }
      return [{ leak, corrigido }]
    }),
  )
}

/**
 * "O que corrigir primeiro" (seção 6 de docs/decisoes.md): só contas, sem IA.
 * Recebe todas as sessões do período e separa os desafios sozinha.
 */
export function leaks(sessoes: SessaoSalva[], spots: SpotDeTreino[]): { abertos: Leak[]; corrigidos: Leak[] } {
  const desafios = soDesafios(sessoes)
  const todos = spots
    .flatMap((spot) => leaksDoSpot(desafios, spot))
    .sort(
      ({ leak: a }, { leak: b }) =>
        b.errosPor100 - a.errosPor100 ||
        b.total.parcela - a.total.parcela ||
        b.total.erros - a.total.erros ||
        `${a.spot}/${a.familia}/${a.direcao}`.localeCompare(`${b.spot}/${b.familia}/${b.direcao}`),
    )
  return {
    abertos: todos.filter((x) => !x.corrigido).map((x) => x.leak),
    corrigidos: todos.filter((x) => x.corrigido).map((x) => x.leak),
  }
}

export function fraseDoLeak({ familia, direcao }: Pick<Leak, 'familia' | 'direcao'>): string {
  if (direcao === 'tight') return `Você folda ${familia} demais`
  if (direcao === 'loose') return `Você joga ${familia} demais`
  return direcao === 'passive' ? `Você só paga com ${familia}` : `Você aumenta ${familia} demais`
}
