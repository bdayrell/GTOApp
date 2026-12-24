import { z } from 'zod'
import { MODOS_DA_SESSAO, type ModoDaSessao } from '../domain/progresso.ts'

/**
 * Última configuração da tela inicial e do treino (decisões, T2 e T8).
 * Fica numa chave separada do progresso: perder isto só volta ao padrão.
 */
export interface Preferencias {
  modo: ModoDaSessao
  /** ids da última página usada no início; null = todos. */
  spots: string[] | null
  /** O que foi marcado em "Escolher spots". */
  escolhidos: string[]
  tipo: 'facil' | 'dificil'
  n: number
  /** 0 = livre. */
  total: number
  avancar: boolean
  rangeAberto: boolean
  /** Arrastar as cartas para responder. */
  gestos: boolean
  vibrar: boolean
  /** Para a saudação do início; vazio = sem nome. Fica só no aparelho. */
  nome: string
}

export const CHAVE_PREFERENCIAS = 'treino-preflop:preferencias'

type Deposito = Pick<Storage, 'getItem' | 'setItem'>

const campos = {
  modo: z.enum(MODOS_DA_SESSAO),
  spots: z.array(z.string()).nullable(),
  escolhidos: z.array(z.string()),
  tipo: z.enum(['facil', 'dificil']),
  n: z.number().int().min(1).max(3),
  total: z.number().int().min(0),
  avancar: z.boolean(),
  rangeAberto: z.boolean(),
  gestos: z.boolean(),
  vibrar: z.boolean(),
  nome: z.string(),
} satisfies Record<keyof Preferencias, z.ZodType>

/** Lê campo por campo: o que estiver estragado volta ao padrão, o resto fica. */
export function lerPreferencias(deposito: Deposito, padrao: Preferencias): Preferencias {
  let salvo: Record<string, unknown> = {}
  try {
    const lido: unknown = JSON.parse(deposito.getItem(CHAVE_PREFERENCIAS) ?? '{}')
    if (lido && typeof lido === 'object') salvo = lido as Record<string, unknown>
  } catch {
    return padrao
  }
  const r: Record<string, unknown> = { ...padrao }
  for (const [nome, esquema] of Object.entries(campos)) {
    const v = esquema.safeParse(salvo[nome])
    if (v.success) r[nome] = v.data
  }
  const p = r as unknown as Preferencias
  // Antes do redesign só havia uma lista de spots marcados.
  if (salvo.escolhidos === undefined && p.spots && p.spots.length > 1) p.escolhidos = p.spots
  return p
}

export const gravarPreferencias = (deposito: Deposito, p: Preferencias): void =>
  deposito.setItem(CHAVE_PREFERENCIAS, JSON.stringify(p))
