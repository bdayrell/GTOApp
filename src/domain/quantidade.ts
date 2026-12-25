/** Uma curva: passos curtos em sessões curtas, longos nas longas. */
const faixa = (de: number, ate: number, passo: number) => Array.from({ length: Math.round((ate - de) / passo) + 1 }, (_, i) => de + i * passo)

/** 0 = livre, no fim da curva. */
export const MAOS_DO_ESTUDO = [...faixa(5, 50, 5), ...faixa(60, 100, 10), ...faixa(125, 200, 25), ...faixa(250, 500, 50), ...faixa(600, 1000, 100), ...faixa(1500, 3000, 500), 0]
/** Começa em 20: é o mínimo para ter 8 mãos de fold e 8 de jogo, que a mira exige. */
export const MAOS_DO_DESAFIO_A_ESCOLHER = [...faixa(20, 50, 5), ...faixa(60, 100, 10), ...faixa(125, 200, 25), 250, 300]

/** A casa da curva mais perto de um número qualquer. */
export const casaDe = (curva: number[], valor: number): number =>
  curva.includes(valor) ? curva.indexOf(valor) : curva.reduce((m, n, i) => (Math.abs(n - valor) < Math.abs(curva[m]! - valor) ? i : m), 0)
