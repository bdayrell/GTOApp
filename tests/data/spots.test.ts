import { describe, expect, test } from 'vitest'
import { lerDados } from '../../build/ler-dados.ts'
import { lerResumo } from '../../src/domain/spot.ts'

const dados = lerDados(process.cwd())

describe('spots em data/spots', () => {
  test('existe pelo menos um spot', () => {
    expect(dados.spots.length).toBeGreaterThan(0)
  })
  test.each(dados.spots)('$arquivo tem nome e o id igual ao nome do arquivo', ({ arquivo, conteudo }) => {
    expect(() => lerResumo(arquivo, conteudo)).not.toThrow()
  })
})
