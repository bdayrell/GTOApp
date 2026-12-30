import type { SessaoSalva } from './progresso.ts'

const DIA_MS = 86_400_000

const meiaNoite = (ms: number) => new Date(ms).setHours(0, 0, 0, 0)
/** Dias de calendário entre as duas datas: ontem às 23h é 1, mesmo com menos de 24 horas. */
const diasEntre = (antes: number, depois: number) => Math.round((meiaNoite(depois) - meiaNoite(antes)) / DIA_MS)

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
