import { describe, expect, test } from 'vitest'
import { paginaDaSelecao, paginasDeSpots } from '../../src/domain/selecao.ts'
import { btnOpen } from './ajuda.ts'

const spots = ['utg', 'co', 'btn'].map((id) => ({ ...btnOpen('22+', id), name: `Open do ${id.toUpperCase()}` }))
const nomes = (escolhidos: string[]) => paginasDeSpots(spots, escolhidos).map((p) => p.nome)

describe('páginas do início', () => {
  test('"Todos os spots" primeiro, depois um por spot', () =>
    expect(nomes([])).toEqual(['Todos os spots', 'Open do UTG', 'Open do CO', 'Open do BTN']))
  test('marcou 2 de 3: ganha a página "2 spots escolhidos"', () => {
    const p = paginasDeSpots(spots, ['btn', 'utg']).at(-1)!
    expect(p.nome).toBe('2 spots escolhidos')
    expect(p.spots.map((s) => s.id)).toEqual(['utg', 'btn'])
  })
  test('marcar 1 ou todos não cria página: ela já existe', () => {
    expect(nomes(['btn'])).toHaveLength(4)
    expect(nomes(['utg', 'co', 'btn'])).toHaveLength(4)
  })
  test('spot que não existe mais é ignorado', () => expect(nomes(['btn', 'sumiu'])).toHaveLength(4))
})

describe('abre na última página usada', () => {
  const pagina = (selecao: string[] | null, escolhidos: string[] = []) => paginaDaSelecao(paginasDeSpots(spots, escolhidos), selecao)
  test('todos, um spot ou os escolhidos, em qualquer ordem', () => {
    expect(pagina(null)).toBe(0)
    expect(pagina(['utg', 'co', 'btn'])).toBe(0)
    expect(pagina(['btn'])).toBe(3)
    expect(pagina(['btn', 'utg'], ['utg', 'btn'])).toBe(4)
  })
  test('seleção que não existe mais: volta para todos', () => expect(pagina(['sumiu'])).toBe(0))
})
