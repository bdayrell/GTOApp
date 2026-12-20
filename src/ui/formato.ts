export const segundos = (ms: number) => `${(ms / 1000).toFixed(1).replace('.', ',')} s`
export const porcento = (parcela: number) => `${Math.round(parcela * 100)}%`
export const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`
