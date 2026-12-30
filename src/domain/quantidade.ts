/** Quantas mãos dá para escolher no treino livre. 0 = até você parar. */
export const MAOS_DO_TREINO = [10, 30, 50, 100, 0]

/** A opção mais perto de um número qualquer; 0 só vale como ele mesmo. */
export const opcaoMaisPerto = (valor: number): number =>
  MAOS_DO_TREINO.includes(valor) ? valor : MAOS_DO_TREINO.filter((n) => n > 0).reduce((m, n) => (Math.abs(n - valor) < Math.abs(m - valor) ? n : m))
