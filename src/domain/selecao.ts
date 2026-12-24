import type { SpotDeTreino } from './spot-de-treino.ts'

/** Uma página do carrossel do início. */
export interface PaginaDeSpots {
  id: string
  nome: string
  spots: SpotDeTreino[]
}

/** "Todos os spots", um por spot e, se você marcou alguns, "N spots escolhidos". */
export function paginasDeSpots(spots: SpotDeTreino[], escolhidos: string[]): PaginaDeSpots[] {
  const marcados = spots.filter((s) => escolhidos.includes(s.id))
  const paginas: PaginaDeSpots[] = [
    { id: 'todos', nome: 'Todos os spots', spots },
    ...spots.map((s) => ({ id: s.id, nome: s.name, spots: [s] })),
  ]
  if (marcados.length > 1 && marcados.length < spots.length) {
    paginas.push({ id: 'escolhidos', nome: `${marcados.length} spots escolhidos`, spots: marcados })
  }
  return paginas
}

/** A página com exatamente os spots da seleção salva; null ou seleção que não existe mais = todos. */
export function paginaDaSelecao(paginas: PaginaDeSpots[], selecao: string[] | null): number {
  if (selecao === null) return 0
  const ids = new Set(selecao)
  const i = paginas.findIndex((p) => p.spots.length === ids.size && p.spots.every((s) => ids.has(s.id)))
  return Math.max(0, i)
}

/** Daqui para cima a lista de spots é dividida por tipo. */
const SPOTS_SEM_GRUPO = 6

/** Os spots da lista, agrupados pelo que o herói enfrenta: ninguém abriu, um open, um 3bet... `nome` null = lista única. */
export function gruposDeSpots(spots: SpotDeTreino[]): { nome: string | null; spots: SpotDeTreino[] }[] {
  if (spots.length <= SPOTS_SEM_GRUPO) return [{ nome: null, spots }]
  const raises = (s: SpotDeTreino) => s.history.filter((h) => h.action === 'raise').length
  return [...new Set(spots.map(raises))]
    .sort((a, b) => a - b)
    .map((n) => {
      const doTipo = spots.filter((s) => raises(s) === n)
      return { nome: n === 0 ? 'Open' : `Contra ${n === 1 ? 'open' : `${n + 1}bet`}`, spots: doTipo }
    })
}
