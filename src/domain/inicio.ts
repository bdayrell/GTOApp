import { soDesafios } from './evolucao.ts'
import { leituraDaMira, mira } from './mira.ts'
import { porPeriodo, type SessaoSalva } from './progresso.ts'
import { placar } from './relatorio.ts'
import type { SpotDeTreino } from './spot-de-treino.ts'

const PERIODO_DIAS = 30
const DIA_MS = 86_400_000

const meiaNoite = (ms: number) => new Date(ms).setHours(0, 0, 0, 0)
/** Dias de calendário entre as duas datas: ontem às 23h é 1, mesmo com menos de 24 horas. */
const diasEntre = (antes: number, depois: number) => Math.round((meiaNoite(depois) - meiaNoite(antes)) / DIA_MS)

function decisoesDosDesafios(sessoes: SessaoSalva[], spots: SpotDeTreino[]) {
  const versoes = new Map(spots.map((s) => [s.id, s.version]))
  return soDesafios(sessoes).flatMap((s) => s.decisoes.filter((d) => versoes.get(d.spot) === d.versao))
}

/** Quantos desafios de um spot nos últimos 30 dias, e a parcela de acerto; null sem nenhum. */
export function desafiosRecentes(
  sessoes: SessaoSalva[],
  spot: SpotDeTreino,
  agora: number,
): { desafios: number; acerto: number } | null {
  const porDesafio = porPeriodo(sessoes, PERIODO_DIAS, agora)
    .map((s) => decisoesDosDesafios([s], [spot]))
    .filter((ds) => ds.length > 0)
  if (porDesafio.length === 0) return null
  return { desafios: porDesafio.length, acerto: placar(porDesafio.flat()).parcelaDeAcertos }
}

/** A frase embaixo do nome do spot no início: como você está nos desafios dos últimos 30 dias. */
export function resumoDosDesafios(sessoes: SessaoSalva[], spots: SpotDeTreino[], agora: number): string {
  const decisoes = decisoesDosDesafios(porPeriodo(sessoes, PERIODO_DIAS, agora), spots)
  if (decisoes.length === 0) {
    return decisoesDosDesafios(sessoes, spots).length > 0
      ? `Nenhum desafio nos últimos ${PERIODO_DIAS} dias.`
      : 'Você ainda não fez um desafio aqui.'
  }
  const acerto = `${Math.round(placar(decisoes).parcelaDeAcertos * 100)}% de acerto nos desafios.`
  if (spots.length === 1) return `${acerto} ${leituraDaMira(mira(spots[0]!, decisoes)!)}`

  const dias = diasEntre(Math.max(...decisoes.map((d) => d.em)), agora)
  return `${acerto} Último desafio ${dias <= 0 ? 'hoje' : dias === 1 ? 'ontem' : `há ${dias} dias`}.`
}

export interface Semana {
  /** Sete dias, terminando hoje. */
  dias: { letra: string; maos: number }[]
  maos: number
  diasJogados: number
}

/** Quantas mãos por dia, de estudo e de desafio: aqui conta o hábito, não o acerto. */
export function maosDaSemana(sessoes: SessaoSalva[], agora: number): Semana {
  const porDia = Array<number>(7).fill(0)
  for (const d of sessoes.flatMap((s) => s.decisoes)) {
    const atras = diasEntre(d.em, agora)
    if (atras >= 0 && atras < 7) porDia[6 - atras]!++
  }
  const hoje = new Date(agora).getDay()
  return {
    dias: porDia.map((maos, i) => ({ letra: 'DSTQQSS'[(hoje + i + 1) % 7]!, maos })),
    maos: porDia.reduce((a, b) => a + b, 0),
    diasJogados: porDia.filter((n) => n > 0).length,
  }
}

export function saudacao(hora: number, nome: string): string {
  const texto = hora < 5 || hora >= 18 ? 'Boa noite' : hora < 12 ? 'Bom dia' : 'Boa tarde'
  return nome.trim() ? `${texto}, ${nome.trim()}` : texto
}
