import type { Mira } from './mira.ts'
import type { Decisao } from './pontuacao.ts'
import { direcaoDoErro, placar, type Direcao } from './relatorio.ts'
import { erroMaisComum } from './resultado.ts'

/** Quem você foi na mesa: um bicho por jeito de errar, e o tubarão para quem quase não errou. */
export type Personagem = 'tartaruga' | 'polvo' | 'preguica' | 'touro' | 'tubarao' | 'camaleao'

/** Com menos mãos, um erro só já mudaria o bicho. */
export const MAOS_PARA_O_PERSONAGEM = 10
const ACERTO_DO_TUBARAO = 0.9

/** Um lado só vira jeito de jogar se ele se repete e responde pela maior parte dos erros. */
const ERROS_PARA_UM_JEITO = 3
const PARTE_PARA_UM_JEITO = 0.6

const MISTURA: [Direcao, string, string][] = [
  ['tight', 'fold a mais', 'folds a mais'],
  ['loose', 'entrada a mais', 'entradas a mais'],
  ['passive', 'call no lugar de raise', 'calls no lugar de raise'],
  ['aggressive', 'raise no lugar de call', 'raises no lugar de call'],
]

const DO_LADO: Record<Direcao, Personagem> = { tight: 'tartaruga', loose: 'polvo', passive: 'preguica', aggressive: 'touro' }

export interface FichaDoJogador {
  quem: Personagem
  nome: string
  /** Em destaque. */
  titulo: string
  explica: string
}

/** null com poucas mãos: aí só o placar fala. */
export function fichaDoJogador(decisoes: Decisao[], mira: Mira | null): FichaDoJogador | null {
  const { maos, acertos, parcelaDeAcertos } = placar(decisoes)
  if (maos < MAOS_PARA_O_PERSONAGEM) return null
  const erros = (lado: Direcao) => decisoes.filter((d) => d.nota === 'erro' && direcaoDoErro(d.acao, d.esperada) === lado).length
  if (parcelaDeAcertos >= ACERTO_DO_TUBARAO) {
    return { quem: 'tubarao', nome: 'Tubarão', titulo: 'Colado no range', explica: `Quase nada escapou: ${acertos} de ${maos} mãos como o range joga.` }
  }
  const lado = erroMaisComum(decisoes, mira)?.direcao ?? null
  if (!lado || erros(lado) < ERROS_PARA_UM_JEITO || erros(lado) < (maos - acertos) * PARTE_PARA_UM_JEITO) {
    const partes = MISTURA.filter(([l]) => erros(l) > 0).map(([l, um, varios]) => `${erros(l)} ${erros(l) === 1 ? um : varios}`)
    const lista = partes.length > 1 ? `${partes.slice(0, -1).join(', ')} e ${partes.at(-1)}` : partes[0]!
    return { quem: 'camaleao', nome: 'Camaleão', titulo: 'Erros sem padrão', explica: `Mudou de cor pelo caminho: ${lista}.` }
  }
  const cabiam = decisoes.filter((d) =>
    lado === 'tight' ? d.esperada !== 'fold' : d.esperada === (lado === 'loose' ? 'fold' : lado === 'passive' ? 'raise' : 'call'),
  ).length
  const n = `${erros(lado)} de ${cabiam}`
  const quem = DO_LADO[lado]
  switch (lado) {
    case 'tight':
      return { quem, nome: 'Tartaruga', titulo: 'Fold demais', explica: `Na dúvida, casco. Largou ${n} mãos que o range joga.` }
    case 'loose':
      return { quem, nome: 'Polvo', titulo: 'Mãos demais', explica: `Um braço em cada pote. Entrou com ${n} mãos que o range larga.` }
    case 'passive':
      return { quem, nome: 'Preguiça', titulo: 'Faltou raise', explica: `Jogo passivo, sem pressa de atacar: ${n} raises viraram call.` }
    case 'aggressive':
      return { quem, nome: 'Touro', titulo: 'Raise demais', explica: `Viu vermelho e foi: ${n} calls viraram raise.` }
  }
}
