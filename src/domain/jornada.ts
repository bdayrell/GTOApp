import { z } from 'zod'
import { temBorda } from './borda.ts'
import { nosSpots, queContam, queMedem } from './contas.ts'
import { embaralhar, sortearDesafio } from './desafio.ts'
import type { Dificuldade } from './dificuldade.ts'
import type { Mao } from './maos.ts'
import type { Decisao } from './pontuacao.ts'
import type { PassoVencido, SessaoSalva } from './progresso.ts'
import { placar } from './relatorio.ts'
import type { MaoSorteada, Sorteador } from './sorteio.ts'
import type { SpotDeTreino } from './spot-de-treino.ts'

/** Um spot da jornada, como está em data/jornada.yaml. */
export interface ParadaDaJornada {
  spot: string
  /** O valor da ficha: é do spot, e não muda de um passo para o outro. */
  ficha: number
  duasPartes: boolean
  mistura: string[]
  maisFraco: boolean
}

const esquema = z.strictObject({
  jornada: z
    .array(
      z.strictObject({
        spot: z.string(),
        ficha: z.number().int().positive(),
        duasPartes: z.boolean().default(false),
        mistura: z.array(z.string()).max(3).default([]),
        maisFraco: z.boolean().default(false),
      }),
    )
    .min(1),
})

/** Lê data/jornada.yaml: a ordem em que os spots se aprendem, e o que volta em cada travessia. */
export function lerJornada(conteudo: unknown): ParadaDaJornada[] {
  const r = esquema.safeParse(conteudo)
  if (!r.success) throw new Error(r.error.issues.map((i) => `jornada.yaml: ${i.path.join('.')}: ${i.message}`).join('\n'))
  const { jornada } = r.data
  const vistos = new Set<string>()
  for (const { spot, mistura } of jornada) {
    if (vistos.has(spot)) throw new Error(`jornada.yaml: ${spot} aparece duas vezes`)
    const depois = mistura.find((m) => !vistos.has(m))
    if (depois) throw new Error(`jornada.yaml: ${spot} mistura ${depois}, que não vem antes dele`)
    vistos.add(spot)
  }
  return jornada
}

/** Os spots na ordem de aprender. Quem não está nela vai para o fim, como estava. */
export function naOrdem<T extends { id: string }>(spots: T[], jornada: Pick<ParadaDaJornada, 'spot'>[]): T[] {
  const lugar = (s: T) => {
    const i = jornada.findIndex((p) => p.spot === s.id)
    return i < 0 ? jornada.length : i
  }
  return [...spots].sort((a, b) => lugar(a) - lugar(b))
}

export type Passo = 'base' | 'base-2' | 'subida' | 'cume' | 'travessia'
/** Depois de dominar o spot, para quem quiser: não abre nada. */
export type Desafio = Passo | 'insane'

/** Todo passo tem o tamanho de um treino curto. */
export const MAOS_DO_PASSO = 30
/** Na travessia, metade é do spot novo e metade dos anteriores. */
const MAOS_DO_NOVO = 15
export const ACERTOS_PARA_VENCER = 24
export const ACERTOS_NO_NOVO = 11
const ANTERIORES_NA_TRAVESSIA = 3
const DIAS_PARA_ESFRIAR = 14
const DIA_MS = 86_400_000

const MEDIUM = 3
const DIFICULDADE: Record<Desafio, Dificuldade> = { base: MEDIUM, 'base-2': MEDIUM, subida: MEDIUM, cume: 2, travessia: MEDIUM, insane: 1 }

export const ehBase = (passo: Desafio): passo is 'base' | 'base-2' => passo === 'base' || passo === 'base-2'
export const nomeDoPasso = (passo: Desafio): string =>
  ({ base: 'Base', 'base-2': 'Base', subida: 'Subida', cume: 'Cume', travessia: 'Travessia', insane: 'Insane' })[passo]
/** Spot em que o range não muda nunca não tem mão difícil para sortear. */
export const dificuldadeDoPasso = (passo: Desafio, spots: SpotDeTreino[]): Dificuldade => (spots.every((s) => temBorda(s.niveis)) ? DIFICULDADE[passo] : 0)

export interface EstadoDoSpot {
  spot: SpotDeTreino
  ficha: number
  /** Névoa: ainda fechado. Aberto: dá para treinar. Dominado: venceu o último passo, e isso não se perde. */
  estado: 'nevoa' | 'aberto' | 'dominado'
  passos: Passo[]
  /** Quantos passos já venceu. */
  feitos: number
  /** O próximo a vencer; null no spot dominado. */
  atual: Passo | null
  /** Spot dominado e parado há 14 dias ou mais: quantos dias. */
  semTreinar: number | null
  insane: boolean
  /** O spot que falta dominar para abrir este; null se já está aberto. */
  espera: SpotDeTreino | null
}

/** Os passos de um spot. O primeiro da jornada não tem travessia: ainda não há o que misturar. */
function passosDe(parada: ParadaDaJornada, spots: SpotDeTreino[]): Passo[] {
  const comTravessia = parada.mistura.some((id) => spots.some((s) => s.id === id))
  return ['base', ...(parada.duasPartes ? (['base-2'] as const) : []), 'subida', 'cume', ...(comTravessia ? (['travessia'] as const) : [])]
}

/** Como está cada spot da jornada. Só olha os passos vencidos: errar depois não tira nada do lugar. */
export function estadoDaJornada(
  jornada: ParadaDaJornada[],
  spots: SpotDeTreino[],
  vencidos: PassoVencido[],
  sessoes: SessaoSalva[],
  agora: number,
): EstadoDoSpot[] {
  const paradas = jornada.flatMap((parada) => {
    const spot = spots.find((s) => s.id === parada.spot)
    return spot ? [{ parada, spot }] : []
  })
  const venceu = (spot: string, passo: string) => vencidos.some((v) => v.spot === spot && v.passo === passo)
  const ultimaVez = new Map<string, number>()
  for (const d of queContam(sessoes).flatMap((s) => s.decisoes)) ultimaVez.set(d.spot, Math.max(d.em, ultimaVez.get(d.spot) ?? 0))

  const estados = paradas.map(({ parada, spot }): EstadoDoSpot => {
    const passos = passosDe(parada, spots)
    // Quem venceu a subida sem passar pela base já sabe o que a base ensina.
    const feitos = passos.findLastIndex((p) => venceu(spot.id, p)) + 1
    const dominado = feitos === passos.length
    const ultima = Math.max(ultimaVez.get(spot.id) ?? 0, ...vencidos.filter((v) => v.spot === spot.id).map((v) => v.em))
    const parado = Math.floor((agora - ultima) / DIA_MS)
    return {
      spot,
      ficha: parada.ficha,
      estado: dominado ? 'dominado' : 'aberto',
      passos,
      feitos,
      atual: passos[feitos] ?? null,
      semTreinar: dominado && parado >= DIAS_PARA_ESFRIAR ? parado : null,
      insane: venceu(spot.id, 'insane'),
      espera: null,
    }
  })
  // Um spot novo no meio da jornada não fecha os que você já tinha aberto depois dele.
  const maisLonge = estados.findLastIndex((e) => e.feitos > 0)
  return estados.map((e, i) => {
    const antes = estados[i - 1]
    if (!antes || i <= maisLonge || antes.estado === 'dominado') return e
    return { ...e, estado: 'nevoa', espera: estados.slice(0, i).findLast((x) => x.estado !== 'dominado')!.spot }
  })
}

/** O spot que o Início mostra: o primeiro que falta dominar. Com tudo dominado, o que está há mais tempo sem treino. */
export function focoDaJornada(estados: EstadoDoSpot[]): EstadoDoSpot {
  return (
    estados.find((e) => e.estado === 'aberto') ??
    estados.reduce((a, b) => ((b.semTreinar ?? 0) > (a.semTreinar ?? 0) ? b : a), estados.at(-1)!)
  )
}

/** Os spots que voltam na travessia: os escritos na jornada e, se ela pede, o anterior com o menor acerto. */
export function anterioresDaTravessia(id: string, jornada: ParadaDaJornada[], spots: SpotDeTreino[], sessoes: SessaoSalva[]): SpotDeTreino[] {
  const i = jornada.findIndex((p) => p.spot === id)
  const parada = jornada[i]
  if (!parada) return []
  const doApp = (ids: string[]) => ids.flatMap((x) => spots.find((s) => s.id === x) ?? [])
  const fixos = doApp(parada.mistura)
  if (!parada.maisFraco || fixos.length >= ANTERIORES_NA_TRAVESSIA) return fixos
  const medidas = queMedem(sessoes)
  const outros = doApp(jornada.slice(0, i).map((p) => p.spot))
    .filter((s) => !fixos.includes(s))
    .map((spot) => {
      const decisoes = nosSpots(medidas, [spot]).flatMap((s) => s.decisoes)
      return { spot, acerto: decisoes.length > 0 ? placar(decisoes).parcelaDeAcertos : 1 }
    })
    .sort((a, b) => a.acerto - b.acerto)
  return outros[0] ? [...fixos, outros[0].spot] : fixos
}

const PARTES: Record<'base' | 'base-2', (m: Mao) => boolean> = {
  base: (m) => m.endsWith('o'),
  'base-2': (m) => !m.endsWith('o'),
}

/** As 30 mãos de um passo, sempre metade de fold e metade de jogo. `anteriores` só entra na travessia. */
export function maosDoPasso(
  passo: Desafio,
  spot: SpotDeTreino,
  { duasPartes, anteriores }: { duasPartes: boolean; anteriores: SpotDeTreino[] },
  aleatorio: Sorteador,
): MaoSorteada[] {
  if (passo === 'travessia' && anteriores.length > 0) {
    return embaralhar(
      [
        ...sortearDesafio([spot], aleatorio, MAOS_DO_NOVO, dificuldadeDoPasso(passo, [spot])),
        ...sortearDesafio(anteriores, aleatorio, MAOS_DO_PASSO - MAOS_DO_NOVO, dificuldadeDoPasso(passo, anteriores)),
      ],
      aleatorio,
    )
  }
  return sortearDesafio([spot], aleatorio, MAOS_DO_PASSO, dificuldadeDoPasso(passo, [spot]), duasPartes && ehBase(passo) ? PARTES[passo] : undefined)
}

export interface Avaliacao {
  venceu: boolean
  acertos: number
  /** Quantos acertos faltaram; 0 quando venceu. */
  faltaram: number
  /** Na travessia, quantos faltaram só no spot novo. */
  faltaramNoNovo: number
}

/** null enquanto as 30 mãos não acabaram: sair no meio não conta como tentativa. */
export function avaliarPasso(passo: Desafio, spot: string, decisoes: Decisao[]): Avaliacao | null {
  if (decisoes.length < MAOS_DO_PASSO) return null
  const { acertos } = placar(decisoes)
  if (ehBase(passo)) return { venceu: true, acertos, faltaram: 0, faltaramNoNovo: 0 }
  const noNovo = placar(decisoes.filter((d) => d.spot === spot)).acertos
  const faltaram = Math.max(0, ACERTOS_PARA_VENCER - acertos)
  const faltaramNoNovo = passo === 'travessia' ? Math.max(0, ACERTOS_NO_NOVO - noNovo) : 0
  return { venceu: faltaram === 0 && faltaramNoNovo === 0, acertos, faltaram, faltaramNoNovo }
}

/** A ficha como se lê na mesa: 1000 é 1K. */
export const valorDaFicha = (n: number): string => (n >= 1000 ? `${n / 1000}K` : String(n))
