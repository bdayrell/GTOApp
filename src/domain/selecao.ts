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
  const umPorUm = spots.map((s) => ({ id: s.id, nome: s.name, spots: [s] }))
  // Com um spot só, "todos" seria ele mesmo.
  const paginas: PaginaDeSpots[] = spots.length > 1 ? [{ id: 'todos', nome: 'Todos os spots', spots }, ...umPorUm] : umPorUm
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
