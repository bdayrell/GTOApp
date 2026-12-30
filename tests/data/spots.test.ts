import { describe, expect, test } from 'vitest'
import { lerDados } from '../../build/ler-dados.ts'
import { lerConfig } from '../../src/domain/config.ts'
import { TODAS_AS_MAOS } from '../../src/domain/maos.ts'
import { lerRange } from '../../src/domain/notacao.ts'
import { lerOrdem } from '../../src/domain/ordem.ts'
import { rangeEmTexto } from '../../src/domain/range-em-texto.ts'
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
    expect([...lerOrdem(dados.jornada)].sort()).toEqual(carregarSpots(dados.spots).map((s) => s.id).sort()))
  test('config.yaml é válido', () => {
    lerConfig(dados.config)
  })
})
