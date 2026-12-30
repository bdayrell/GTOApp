import { z } from 'zod'
import { MODOS_DA_SESSAO, type ModoDaSessao } from '../domain/progresso.ts'

/**
 * Última configuração da tela inicial e do treino (decisões, T8).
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
  /** Mãos do desafio. */
  totalDesafio: number
  /** Dificuldade do desafio, separada da do estudo: 0 = qualquer mão, 1 a 3 = nível de borda. */
  nDesafio: number
  avancar: boolean
  /** Quanto a resposta fica na tela, em ms. */
  esperaAcerto: number
  esperaErro: number
  /** Quando a linha da mão aparece no estudo. */
  linha: 'nunca' | 'erro' | 'sempre'
  /** Arrastar as cartas para responder. */
  gestos: boolean
  vibrar: boolean
  /** Treina qualquer spot, sem esperar a jornada abrir. */
  todosAbertos: boolean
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
  totalDesafio: z.number().int().min(20),
  nDesafio: z.number().int().min(0).max(3),
  avancar: z.boolean(),
  esperaAcerto: z.number().min(500).max(3000),
  esperaErro: z.number().min(500).max(5000),
  linha: z.enum(['nunca', 'erro', 'sempre']),
  gestos: z.boolean(),
  vibrar: z.boolean(),
  todosAbertos: z.boolean(),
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
