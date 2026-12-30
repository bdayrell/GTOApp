import type { Mira } from './mira.ts'
import type { Decisao } from './pontuacao.ts'
import { nosSpots } from './contas.ts'
import { frequenciaDeRaise } from './frequencia.ts'
import type { SessaoSalva } from './progresso.ts'
import { direcaoDoErro, placar, type Direcao } from './relatorio.ts'
import { erroMaisComum, resultadoDaSessao } from './resultado.ts'
import type { SpotDeTreino } from './spot-de-treino.ts'

/** Quem você foi na mesa: um bicho por jeito de jogar, e o tubarão para quem acerta e ataca na medida. */
export const PERSONAGENS = {
  tartaruga: 'Tartaruga',
  avestruz: 'Avestruz',
  guaxinim: 'Guaxinim',
  polvo: 'Polvo',
  preguica: 'Preguiça',
  touro: 'Touro',
  camaleao: 'Camaleão',
  tubarao: 'Tubarão',
} as const
export type Personagem = keyof typeof PERSONAGENS

/** Com menos mãos, um erro só já mudaria o bicho. */
export const MAOS_PARA_O_PERSONAGEM = 10
const ACERTO_DO_TUBARAO = 0.9

/** Um lado só vira jeito de jogar se ele se repete, pesa no treino e responde pela maior parte dos erros. */
const ERROS_PARA_UM_JEITO = 3
const PARTE_DAS_MAOS = 0.05
const PARTE_DOS_ERROS = 0.6
/** Errar esta parte das mãos que cabiam é o exagero: o avestruz e o polvo. */
const EXAGERO = 0.4

/** O jeito também aparece sem erro nenhum: raise e call podem ser os dois aceitos, e você escolher sempre o mesmo. */
const RAISES_DE_DIFERENCA = 3
const PARTE_DA_PREGUICA = 0.6
const PARTE_DO_TOURO = 1.5

const MISTURA: [Direcao, string, string][] = [
  ['tight', 'fold a mais', 'folds a mais'],
  ['loose', 'entrada a mais', 'entradas a mais'],
  ['passive', 'call no lugar de raise', 'calls no lugar de raise'],
  ['aggressive', 'raise no lugar de call', 'raises no lugar de call'],
]

export interface FichaDoJogador {
  quem: Personagem
  nome: string
  /** Em destaque. */
  titulo: string
  explica: string
}

const ficha = (quem: Personagem, titulo: string, explica: string): FichaDoJogador => ({ quem, nome: PERSONAGENS[quem], titulo, explica })

/** null com poucas mãos: aí só o placar fala. */
export function fichaDoJogador(decisoes: Decisao[], mira: Mira | null): FichaDoJogador | null {
  const { maos, acertos, parcelaDeAcertos } = placar(decisoes)
  if (maos < MAOS_PARA_O_PERSONAGEM) return null
  return (
    peloErro(decisoes, mira) ??
    peloRaise(decisoes) ??
    (parcelaDeAcertos >= ACERTO_DO_TUBARAO
      ? ficha('tubarao', 'Colado no range', `Quase nada escapou: ${acertos} de ${maos} mãos como o range joga.`)
      : semPadrao(decisoes))
  )
}

const errosPara = (decisoes: Decisao[], lado: Direcao) =>
  decisoes.filter((d) => d.nota === 'erro' && direcaoDoErro(d.acao, d.esperada) === lado).length

function peloErro(decisoes: Decisao[], mira: Mira | null): FichaDoJogador | null {
  const comum = erroMaisComum(decisoes, mira)
  if (!comum?.direcao) return null
  const { direcao, vezes, de } = comum
  if (vezes < Math.max(ERROS_PARA_UM_JEITO, decisoes.length * PARTE_DAS_MAOS) || vezes < de * PARTE_DOS_ERROS) return null
  const cabiam = decisoes.filter((d) =>
    direcao === 'tight' ? d.esperada !== 'fold' : d.esperada === (direcao === 'loose' ? 'fold' : direcao === 'passive' ? 'raise' : 'call'),
  ).length
  const n = `${vezes} de ${cabiam}`
  const exagero = vezes >= cabiam * EXAGERO
  switch (direcao) {
    case 'tight':
      return exagero
        ? ficha('avestruz', 'Fold em quase tudo', `Cabeça na areia: largou ${n} mãos que o range joga.`)
        : ficha('tartaruga', 'Fold demais', `Na dúvida, casco. Largou ${n} mãos que o range joga.`)
    case 'loose':
      return exagero
        ? ficha('polvo', 'Todo pote serve', `Um braço em cada pote. Entrou com ${n} mãos que o range larga.`)
        : ficha('guaxinim', 'Mãos demais', `Catou o que o range joga fora: entrou com ${n} mãos de fold.`)
    case 'passive':
      return ficha('preguica', 'Faltou raise', `Jogo passivo, sem pressa de atacar: ${n} raises viraram call.`)
    case 'aggressive':
      return ficha('touro', 'Raise demais', `Viu vermelho e foi: ${n} calls viraram raise.`)
  }
}

function peloRaise(decisoes: Decisao[]): FichaDoJogador | null {
  const { dados, esperados } = frequenciaDeRaise(decisoes)
  if (Math.abs(dados - esperados) < RAISES_DE_DIFERENCA) return null
  const daria = Math.round(esperados)
  const raises = dados === 0 ? 'nenhum raise' : dados === 1 ? '1 raise' : `${dados} raises`
  if (dados <= esperados * PARTE_DA_PREGUICA) {
    return ficha('preguica', 'Faltou raise', `Jogo passivo: deu ${raises} em mãos em que o range daria uns ${daria}.`)
  }
  if (dados >= esperados * PARTE_DO_TOURO) {
    return ficha('touro', 'Raise demais', `Viu vermelho e foi: deu ${raises} em mãos em que o range daria uns ${daria}.`)
  }
  return null
}

function semPadrao(decisoes: Decisao[]): FichaDoJogador {
  const partes = MISTURA.map(([l, um, varios]) => [errosPara(decisoes, l), um, varios] as const)
    .filter(([n]) => n > 0)
    .map(([n, um, varios]) => `${n} ${n === 1 ? um : varios}`)
  const lista = partes.length > 1 ? `${partes.slice(0, -1).join(', ')} e ${partes.at(-1)}` : partes[0]!
  return ficha('camaleao', 'Erros sem padrão', `Mudou de cor pelo caminho: ${lista}.`)
}

/** Quantas vezes cada bicho apareceu, julgando cada treino como no dia. O reforço fica de fora: ele só traz o que você erra. */
export function album(sessoes: SessaoSalva[], spots: SpotDeTreino[]): Record<Personagem, number> {
  const vezes = Object.fromEntries(Object.keys(PERSONAGENS).map((p) => [p, 0])) as Record<Personagem, number>
  for (const s of nosSpots(sessoes, spots)) {
    if (s.tipo === 'reforco') continue
    const f = fichaDoJogador(s.decisoes, resultadoDaSessao(s, [], spots).ultima)
    if (f) vezes[f.quem]++
  }
  return vezes
}
