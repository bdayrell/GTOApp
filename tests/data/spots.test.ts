import { describe, expect, test } from 'vitest'
import { lerDados } from '../../build/ler-dados.ts'
import { lerConfig } from '../../src/domain/config.ts'
import { TODAS_AS_MAOS } from '../../src/domain/maos.ts'
import { lerJornada, maosDoPasso, type Desafio } from '../../src/domain/jornada.ts'
import { lerRange } from '../../src/domain/notacao.ts'
import { rangeEmTexto } from '../../src/domain/range-em-texto.ts'
import { acaoDominante } from '../../src/domain/simplificacao.ts'
import { criarSorteador } from '../../src/domain/sorteio.ts'
import { prepararSpot } from '../../src/domain/spot-de-treino.ts'
import { FOLGA, carregarSpots, montarSpot } from '../../src/domain/spot.ts'

const dados = lerDados(process.cwd())

describe('arquivos reais em data/', () => {
  test('existe pelo menos um spot', () => expect(dados.spots.length).toBeGreaterThan(0))
  test.each(dados.spots)('$arquivo é válido', ({ arquivo, conteudo }) => {
    montarSpot(arquivo, conteudo)
  })
  test.each(dados.spots)('$arquivo: o range em texto diz o mesmo que a grade', ({ arquivo, conteudo }) => {
    const { actions, grade } = montarSpot(arquivo, conteudo)
    for (const { id } of actions) {
      const lido = lerRange(rangeEmTexto(grade, id).replace(/ \((\d+)%\)/g, (_, n) => `:${n / 100}`))
      // O texto arredonda para 1%: a diferença vai até meio ponto.
      for (const mao of TODAS_AS_MAOS) {
        expect(Math.abs((lido.get(mao) ?? 0) - (grade[mao]![id] ?? 0)), `${id} ${mao}`).toBeLessThanOrEqual(0.005 + FOLGA)
      }
    }
  })
  test('nenhum id se repete', () => {
    expect(carregarSpots(dados.spots)).toHaveLength(dados.spots.length)
  })
  test('todo spot tem o seu lugar em jornada.yaml, e lá não há spot que não existe', () =>
    expect(lerJornada(dados.jornada).map((p) => p.spot).sort()).toEqual(carregarSpots(dados.spots).map((s) => s.id).sort()))
  test('todos os passos de todos os spots têm 30 mãos, com fold e jogo', () => {
    const spots = carregarSpots(dados.spots).map((s) => prepararSpot(s, lerConfig(dados.config)))
    for (const { spot: id, duasPartes, mistura } of lerJornada(dados.jornada)) {
      const [spot, ...anteriores] = [id, ...mistura].map((x) => spots.find((s) => s.id === x)!)
      const passos: Desafio[] = ['base', ...(duasPartes ? (['base-2'] as const) : []), 'subida', 'cume', 'insane', ...(mistura.length > 0 ? (['travessia'] as const) : [])]
      for (const passo of passos) {
        const maos = maosDoPasso(passo, spot!, { duasPartes, anteriores }, criarSorteador(1))
        expect(maos, `${id} ${passo}`).toHaveLength(30)
        const folds = maos.filter((m) => acaoDominante(spots.find((s) => s.id === m.spot)!.simples[m.mao]!) === 'fold').length
        expect(folds, `${id} ${passo}`).toBeGreaterThanOrEqual(12)
        expect(folds, `${id} ${passo}`).toBeLessThanOrEqual(18)
        // Uma parte com poucas mãos repetiria sempre as mesmas.
        if (passo !== 'insane') expect(new Set(maos.map((m) => m.spot + m.mao)).size, `${id} ${passo}`).toBeGreaterThanOrEqual(12)
      }
    }
  })
  test('config.yaml é válido', () => {
    lerConfig(dados.config)
  })
})
