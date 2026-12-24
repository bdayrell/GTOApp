export const segundos = (ms: number) => `${(ms / 1000).toFixed(1).replace('.', ',')} s`
export const porcento = (parcela: number) => `${Math.round(parcela * 100)}%`
/** O espaço depois do número não quebra: "3" nunca fica numa linha e "desafios" na outra. */
export const plural = (n: number, um: string, varios: string) => `${n}\u00a0${n === 1 ? um : varios}`
