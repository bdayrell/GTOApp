import { z } from 'zod'
import { TODAS_AS_MAOS } from '../domain/maos.ts'
import { MODOS_DA_SESSAO, TIPOS_DA_SESSAO, type PassoVencido, type SessaoSalva } from '../domain/progresso.ts'
import { ACOES } from '../domain/spot.ts'

/**
 * Mudou o formato salvo? Some 1 aqui, escreva em MIGRACOES a função que leva da
 * versão anterior para a nova e adicione um teste.
 */
export const VERSAO_DO_ESQUEMA = 5

type Dado = Record<string, unknown>
/** A chave é a versão de origem: MIGRACOES[1] leva da versão 1 para a 2. */
type Migracoes = Record<number, (d: Dado) => Dado>
const GRAVIDADE_V1: Record<string, string> = { borda: 'marginal', grave: 'grosseiro' }
const MIGRACOES: Migracoes = {
  // 22/12/2026: "erro de borda" virou erro marginal e "erro grave" virou erro grosseiro (D12, C9).
  1: (d) => ({
    ...d,
    sessoes: (d.sessoes as Dado[]).map((s) => ({
      ...s,
      decisoes: (s.decisoes as Dado[]).map((x) =>
        x.gravidade === undefined ? x : { ...x, gravidade: GRAVIDADE_V1[x.gravidade as string] ?? x.gravidade },
      ),
    })),
  }),
  // 24/12/2026: a sessão ganhou o modo. As antigas entram como desafio (C10).
  2: (d) => ({ ...d, sessoes: (d.sessoes as Dado[]).map((s) => ({ ...s, modo: 'desafio' })) }),
  // 24/12/2026: o desafio ganhou número de mãos e dificuldade. Antes eram sempre 30 mãos com N = 2.
  3: (d) => ({ ...d, sessoes: (d.sessoes as Dado[]).map((s) => (s.modo === 'desafio' ? { ...s, total: 30, n: 2 } : s)) }),
  // 30/12/2026: três listas, prontas para virar tabelas. As mãos saem de dentro da sessão e dizem de qual são.
  4: ({ sessoes, ...d }) => {
    const listas = emListas({ sessoes: (sessoes as SessaoSalva[]).map((s) => ({ ...s, tipo: 'livre' })), passos: [] })
    return { ...d, ...listas }
  },
}

export const CHAVE = 'treino-preflop'
export const CHAVE_ILEGIVEL = 'treino-preflop:ilegivel'

export type Deposito = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

/** O que o app guarda, como as telas usam. */
export interface Progresso {
  sessoes: SessaoSalva[]
  passos: PassoVencido[]
}

const mao = new Set(TODAS_AS_MAOS)
const acao = z.enum(ACOES)
const frequencia = z.number().min(0).max(1).optional()

const esquemaSessao = z.object({
  id: z.string().min(1),
  inicio: z.number(),
  modo: z.enum(MODOS_DA_SESSAO),
  tipo: z.enum(TIPOS_DA_SESSAO).optional(),
  passo: z.object({ spot: z.string(), passo: z.string() }).optional(),
  total: z.number().int().positive().optional(),
  n: z.number().int().min(0).max(3).optional(),
})
const esquemaMao = z.object({
  id: z.string().min(1),
  sessao: z.string().min(1),
  /** Lugar da mão na sessão, a partir de 0. */
  ordem: z.number().int().min(0),
  spot: z.string(),
  versao: z.number(),
  mao: z.string().refine((m) => mao.has(m)),
  acao,
  esperada: acao,
  nota: z.enum(['melhor', 'aceita', 'erro']),
  gravidade: z.enum(['marginal', 'grosseiro']).optional(),
  lento: z.boolean(),
  ms: z.number().min(0),
  em: z.number(),
  rangeAberto: z.boolean().optional(),
  frequencias: z.object({ fold: frequencia, call: frequencia, raise: frequencia }).optional(),
})
const esquemaPasso = z.object({ id: z.string().min(1), spot: z.string(), passo: z.string(), em: z.number(), sessao: z.string() })
const esquema = z.object({
  schemaVersion: z.literal(VERSAO_DO_ESQUEMA),
  sessoes: z.array(esquemaSessao),
  maos: z.array(esquemaMao),
  passos: z.array(esquemaPasso),
})

/** As três listas, como ficam guardadas: cada uma vira uma tabela num banco, e nada calculado entra nelas. */
export interface Listas {
  sessoes: z.infer<typeof esquemaSessao>[]
  maos: z.infer<typeof esquemaMao>[]
  passos: PassoVencido[]
}

export function emListas({ sessoes, passos }: Progresso): Listas {
  return {
    sessoes: sessoes.map(({ decisoes: _, ...s }) => s),
    maos: sessoes.flatMap((s) => s.decisoes.map((d, ordem) => ({ id: `${s.id}/${ordem}`, sessao: s.id, ordem, ...d }))),
    passos,
  }
}

export function deListas({ sessoes, maos, passos }: Listas): Progresso {
  const porSessao = new Map<string, Listas['maos']>(sessoes.map((s) => [s.id, []]))
  for (const m of maos) porSessao.get(m.sessao)?.push(m)
  return {
    sessoes: sessoes
      .map((s) => ({
        ...s,
        decisoes: porSessao
          .get(s.id)!
          .sort((a, b) => a.ordem - b.ordem)
          .map(({ id: _i, sessao: _s, ordem: _o, ...d }) => d),
      }))
      .sort((a, b) => a.inicio - b.inicio),
    passos: [...passos].sort((a, b) => a.em - b.em),
  }
}

export function migrar(dado: Dado, migracoes: Migracoes = MIGRACOES, ate = VERSAO_DO_ESQUEMA): Dado {
  let atual = dado
  for (let v = Number(dado.schemaVersion); v < ate; v++) {
    const passo = migracoes[v]
    if (!passo) throw new Error(`falta a migração da versão ${v}`)
    atual = { ...passo(atual), schemaVersion: v + 1 }
  }
  return atual
}

export const exportar = (p: Progresso): string => JSON.stringify({ schemaVersion: VERSAO_DO_ESQUEMA, ...emListas(p) })

/** Lê um JSON exportado (de qualquer versão antiga) ou dá um erro que o usuário entende. */
export function importar(texto: string): Progresso {
  const recusa = new Error('Este não é um arquivo de progresso deste app.')
  let dado: Dado
  try {
    dado = JSON.parse(texto)
  } catch {
    throw recusa
  }
  if (!Number.isInteger(dado?.schemaVersion)) throw recusa
  if ((dado.schemaVersion as number) > VERSAO_DO_ESQUEMA) {
    throw new Error('Este progresso foi salvo por uma versão mais nova do app. Recarregue a página e tente de novo.')
  }
  let migrado: Dado
  try {
    migrado = migrar(dado)
  } catch {
    throw recusa
  }
  const lido = esquema.safeParse(migrado)
  if (!lido.success) throw recusa
  return deListas(lido.data as Listas)
}

/** O progresso num texto só: a cópia das versões antigas do app, e onde ele fica se o banco do navegador não abrir. */
export function carregar(deposito: Deposito): Progresso & { aviso?: string } {
  const texto = deposito.getItem(CHAVE)
  if (texto === null) return { sessoes: [], passos: [] }
  try {
    return importar(texto)
  } catch {
    // Tira do caminho sem apagar: o próximo salvamento não destrói o que havia.
    deposito.removeItem(CHAVE)
    deposito.setItem(CHAVE_ILEGIVEL, texto)
    return { sessoes: [], passos: [], aviso: 'Não consegui ler o progresso salvo. Guardei uma cópia e comecei do zero.' }
  }
}

export const salvar = (deposito: Deposito, p: Progresso): void => deposito.setItem(CHAVE, exportar(p))

/** Une por id; se a mesma sessão está dos dois lados, fica a que tem mais mãos. */
export function juntar(a: Progresso, b: Progresso): Progresso {
  const sessoes = new Map(a.sessoes.map((s) => [s.id, s]))
  for (const s of b.sessoes) {
    const existente = sessoes.get(s.id)
    if (!existente || s.decisoes.length > existente.decisoes.length) sessoes.set(s.id, s)
  }
  const passos = new Map([...b.passos, ...a.passos].map((p) => [p.id, p]))
  return {
    sessoes: [...sessoes.values()].sort((x, y) => x.inicio - y.inicio),
    passos: [...passos.values()].sort((x, y) => x.em - y.em),
  }
}
