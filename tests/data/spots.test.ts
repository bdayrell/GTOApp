import { describe, expect, test } from 'vitest'
import { lerDados } from '../../build/ler-dados.ts'
import { lerConfig } from '../../src/domain/config.ts'
import { carregarSpots, montarSpot } from '../../src/domain/spot.ts'

const dados = lerDados(process.cwd())

describe('arquivos reais em data/', () => {
  test('existe pelo menos um spot', () => expect(dados.spots.length).toBeGreaterThan(0))
  test.each(dados.spots)('$arquivo é válido', ({ arquivo, conteudo }) => {
    montarSpot(arquivo, conteudo)
  })
  test('nenhum id se repete', () => {
    expect(carregarSpots(dados.spots)).toHaveLength(dados.spots.length)
  })
  test('config.yaml é válido', () => {
    lerConfig(dados.config)
  })
})
