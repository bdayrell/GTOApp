import { z } from 'zod'
import { TODAS_AS_MAOS, type Mao } from './maos.ts'
import { ErroDeNotacao, lerRange } from './notacao.ts'

export const POSICOES = ['UTG', 'HJ', 'CO', 'BTN', 'SB', 'BB'] as const
/** Da menos para a mais agressiva. */
export const ACOES = ['fold', 'call', 'raise'] as const

export type Posicao = (typeof POSICOES)[number]
export type IdAcao = (typeof ACOES)[number]
/** Frequência (0 a 1) de cada ação do spot numa mão. A soma é sempre 1. */
export type Frequencias = Partial<Record<IdAcao, number>>
/** Frequências das 169 classes de mão. */
export type Grade = Record<Mao, Frequencias>

/** Folga para contas com decimais (0.7 + 0.3 nem sempre dá 1 exato no computador). */
export const FOLGA = 1e-9

const posicao = z.enum(POSICOES)
const acao = z.enum(ACOES)
const positivo = z.number().positive()

export const esquemaLimiares = z.strictObject({
  minFreq: z.number().min(0).max(0.5),
  maxFreq: z.number().min(0.5).max(1),
})
export type Limiares = z.infer<typeof esquemaLimiares>

const esquemaSpot = z.strictObject({
  id: z.string().min(1),
  name: z.string().min(1),
  format: z.enum(['cash-6max']),
  stackBB: positivo,
  ante: z.number().min(0),
  hero: posicao,
  history: z.array(z.strictObject({ pos: posicao, action: acao, sizeBB: positivo.optional() })),
  actions: z
    .array(z.strictObject({ id: acao, sizeBB: positivo.optional(), label: z.string().min(1).optional() }))
    .min(2),
  default: acao,
  /** id de outro spot: aqui só chegam as mãos que você aumentou nele. */
  reach: z.string().min(1).optional(),
  range: z.partialRecord(z.string(), z.string()),
  source: z.string().min(1),
  version: z.number().int().positive(),
  tags: z.array(z.string()).default([]),
  simplify: esquemaLimiares.partial().optional(),
})

export type Spot = Omit<z.infer<typeof esquemaSpot>, 'range'> & {
  /** Frequências como vieram do arquivo, antes de simplificar. */
  grade: Grade
  /** Com que frequência você chega aqui com cada mão. Só em spot com `reach`. */
  chegada?: Record<Mao, number>
}

export interface ArquivoDeSpot {
  arquivo: string
  conteudo: unknown
}

/** Transforma o conteúdo de um YAML em spot, ou dá erro dizendo o arquivo e a mão. */
export function montarSpot(arquivo: string, conteudo: unknown): Spot {
  const lido = esquemaSpot.safeParse(conteudo)
  if (!lido.success) {
    throw new Error(
      lido.error.issues.map((i) => `${arquivo}: ${i.path.join('.') || 'arquivo'}: ${i.message}`).join('\n'),
    )
  }
  const { range, ...spot } = lido.data
  const erros: string[] = []

  if (spot.id !== arquivo.replace(/\.ya?ml$/, '')) {
    erros.push(`o id "${spot.id}" não bate com o nome do arquivo`)
  }
  const ids = spot.actions.map((a) => a.id)
  ids.forEach((id, i) => {
    if (ids.indexOf(id) !== i) erros.push(`"${id}" aparece duas vezes em actions`)
  })
  if (!ids.includes(spot.default)) erros.push(`default "${spot.default}" não existe em actions`)

  const porAcao = new Map<IdAcao, Map<Mao, number>>()
  for (const [id, texto] of Object.entries(range)) {
    if (!ids.includes(id as IdAcao)) {
      erros.push(`range: "${id}" não existe em actions`)
      continue
    }
    try {
      porAcao.set(id as IdAcao, lerRange(texto ?? ''))
    } catch (e) {
      if (!(e instanceof ErroDeNotacao)) throw e
      erros.push(`range de ${id}: ${e.message}`)
    }
  }

  const grade: Grade = {}
  for (const mao of TODAS_AS_MAOS) {
    const f: Frequencias = {}
    let soma = 0
    for (const id of ids) {
      f[id] = porAcao.get(id)?.get(mao) ?? 0
      soma += f[id]!
    }
    if (soma > 1 + FOLGA) erros.push(`${mao} soma ${soma.toFixed(2)}, máximo 1`)
    const sobra = 1 - soma
    if (sobra > FOLGA) f[spot.default] = (f[spot.default] ?? 0) + sobra
    grade[mao] = f
  }

  if (erros.length > 0) throw new Error(erros.map((e) => `${arquivo}: ${e}`).join('\n'))
  return { ...spot, grade }
}

/** Monta todos os spots. Se algum estiver errado, o erro lista os problemas de todos os arquivos. */
export function carregarSpots(arquivos: ArquivoDeSpot[]): Spot[] {
  const spots: Spot[] = []
  const erros: string[] = []
  for (const { arquivo, conteudo } of arquivos) {
    try {
      const spot = montarSpot(arquivo, conteudo)
      if (spots.some((s) => s.id === spot.id)) erros.push(`${arquivo}: o id "${spot.id}" se repete`)
      else spots.push(spot)
    } catch (e) {
      erros.push((e as Error).message)
    }
  }
  for (const spot of spots) {
    if (spot.reach === undefined) continue
    const anterior = spots.find((s) => s.id === spot.reach)
    const erro = !anterior
      ? `reach aponta para "${spot.reach}", que não existe`
      : anterior.hero !== spot.hero
        ? `reach aponta para "${spot.reach}", que é de outra posição (${anterior.hero})`
        : !anterior.actions.some((a) => a.id === 'raise')
          ? `reach aponta para "${spot.reach}", que não tem raise`
          : null
    if (erro) erros.push(`${spot.id}.yaml: ${erro}`)
    else spot.chegada = Object.fromEntries(TODAS_AS_MAOS.map((m) => [m, anterior!.grade[m]!.raise ?? 0]))
  }
  if (erros.length > 0) throw new Error(erros.join('\n'))
  return spots
}

/** "open", "3bet", "4bet"... conforme quantos raises já houve antes do herói. */
export function nomeDaAcao(spot: Pick<Spot, 'history'>, id: IdAcao): string {
  if (id !== 'raise') return id
  const raises = spot.history.filter((h) => h.action === 'raise').length
  return raises === 0 ? 'open' : `${raises + 2}bet`
}

/** Texto do botão: o `label` do arquivo ou o nome da ação. */
export function rotuloDaAcao(spot: Pick<Spot, 'history' | 'actions'>, id: IdAcao): string {
  const label = spot.actions.find((a) => a.id === id)?.label
  if (label) return label
  const nome = nomeDaAcao(spot, id)
  return nome[0]!.toUpperCase() + nome.slice(1)
}
