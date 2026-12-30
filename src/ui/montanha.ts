import { criarSorteador, type Sorteador } from '../domain/sorteio.ts'
import { LARGURA_DE_DESKTOP, pintarSerra, preparar } from './serra.ts'

type Ponto = [x: number, y: number]

/** O desenho foi feito num quadro de 390 x 800, com o menu embaixo. Tudo abaixo está nessas medidas. */
const LARGURA = 390
const MEIO = LARGURA / 2
const ALTURA = 800
/** Do pé da barraca até o nome do spot. Numa tela mais baixa o desenho encolhe. */
const ALTURA_DA_CENA = 598
/** Os nomes da barraca e da mesa, em pixels da tela: não encolhem com o desenho. */
const NOMES = { celular: 36, largo: 56 }
const HORIZONTE = 436

/** Largada, primeira e segunda parte da base, subida, cume e travessia: a ficha para no último passo vencido. */
export const PARADAS: Ponto[] = [[194, 628], [304, 556], [130, 477], [272, 394], [222, 247], [338, 352]]
export const INICIAR: Ponto = [MEIO, 694]
export const BARRACA: Ponto = [78, 703]
export const MESA: Ponto = [312, 703]
const CUME = 4

const TRILHA: Ponto[] = [[195, 712], [188, 668], [194, 628], [254, 596], [304, 556], [262, 526], [176, 506], [130, 477], [160, 446], [238, 424], [272, 394], [234, 366], [188, 342], [200, 316], [231, 296], [222, 247]]
const ATE_A_PROXIMA: Ponto[] = [[222, 247], [254, 292], [294, 336], [338, 352], [370, 336], [402, 306]]

function curva(p: Ponto[], n = 26): Ponto[] {
  const r: Ponto[] = []
  for (let i = 0; i < p.length - 1; i++) {
    const [a, b, c, d] = [p[i - 1] ?? p[i]!, p[i]!, p[i + 1]!, p[i + 2] ?? p[i + 1]!]
    for (let k = 0; k < n; k++) {
      const t = k / n
      const eixo = (j: 0 | 1) =>
        0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3)
      r.push([eixo(0), eixo(1)])
    }
  }
  return [...r, p.at(-1)!]
}

const CAMINHO = [...curva(TRILHA), ...curva(ATE_A_PROXIMA).slice(1)]
const FIM_DA_TRILHA = curva(TRILHA).length
/** Em que ponto do caminho fica cada parada. */
const LUGAR = PARADAS.map(([x, y], i) => {
  const [de, ate] = i > CUME ? [FIM_DA_TRILHA, CAMINHO.length] : [0, FIM_DA_TRILHA]
  let melhor = de
  const longe = (k: number) => Math.hypot(CAMINHO[k]![0] - x, CAMINHO[k]![1] - y)
  for (let k = de; k < ate; k++) if (longe(k) < longe(melhor)) melhor = k
  return melhor
})

/** Um ponto entre duas paradas, seguindo a trilha: t vai de 0 a 1. */
export function noCaminho(de: number, para: number, t: number): Ponto {
  const em = LUGAR[de]! + (LUGAR[para]! - LUGAR[de]!) * t
  const i = Math.floor(em)
  const [a, b] = [CAMINHO[i]!, CAMINHO[Math.min(CAMINHO.length - 1, i + 1)]!]
  return [a[0] + (b[0] - a[0]) * (em - i), a[1] + (b[1] - a[1]) * (em - i)]
}

/** A trilha é larga embaixo e fina em cima. */
const larguraEm = (y: number) => 4 + Math.max(0, (y - 240) / 480) ** 1.3 * 16

export interface Quadro {
  escala: number
  /** Do desenho para a tela. */
  naTela: (p: Ponto) => { left: string; top: string }
  dx: number
  dy: number
}
/** Enquadra a cena acima do menu, que ocupa o recuo de baixo da tela. */
export function enquadrar(tela: HTMLElement): Quadro {
  const [L, A] = [tela.clientWidth, tela.clientHeight]
  const menu = parseFloat(getComputedStyle(tela.parentElement!).paddingBottom)
  const pe = A - menu - (innerWidth >= LARGURA_DE_DESKTOP ? NOMES.largo : NOMES.celular)
  const escala = Math.min(L / LARGURA, pe / ALTURA_DA_CENA)
  const [dx, dy] = [L / 2 - MEIO * escala, pe - BARRACA[1] * escala]
  return { escala, dx, dy, naTela: ([x, y]) => ({ left: `${dx + x * escala}px`, top: `${dy + y * escala}px` }) }
}

/** O céu de cada etapa: base no entardecer, subida de noite, cume antes do sol, travessia com o sol no topo. */
export type Momento = 0 | 1 | 2 | 3

interface Tom {
  noite: number
  astro: { x: number; y: number; raio: number }
  claro: string[]
  escuro: string[]
  neve: string
  neveNaSombra: string
  nevoa: string
  colina: string[]
  arvore: string
  chao: string
  feito: string
  buraco: string
  feltro: string
}
const TONS: Tom[] = [
  {
    noite: 0, astro: { x: 51, y: 340, raio: 30 }, claro: ['#d99a83', '#7d6f74', '#2c454d'], escuro: ['#6a6670', '#324a54', '#1b3239'],
    neve: '#ffe2c8', neveNaSombra: '#b7948f', nevoa: '222,170,150', colina: ['#1d373e', '#0f2026'], arvore: '#12262c',
    chao: '#d9b7a5', feito: '#ffe2cc', buraco: '#3b4a52', feltro: '#2f6656',
  },
  {
    noite: 1, astro: { x: 324, y: 132, raio: 21 }, claro: ['#7fa3c6', '#3f6488', '#1d3a55'], escuro: ['#33567a', '#1f3f5e', '#142c42'],
    neve: '#e6f0fa', neveNaSombra: '#8fb0d0', nevoa: '150,182,212', colina: ['#14293c', '#0d1b24'], arvore: '#0d1e2c',
    chao: '#8fb0cf', feito: '#d3e2f0', buraco: '#1d3a55', feltro: '#24594f',
  },
  {
    noite: 0.86, astro: { x: 62, y: 284, raio: 18 }, claro: ['#8a93bd', '#4b5a87', '#22395a'], escuro: ['#3d4b78', '#25385c', '#162a42'],
    neve: '#f3e6ee', neveNaSombra: '#a99fc4', nevoa: '196,170,196', colina: ['#172b40', '#0d1b24'], arvore: '#0f2030',
    chao: '#a7a6cf', feito: '#dcd8ee', buraco: '#2b3d63', feltro: '#2c5557',
  },
  {
    noite: 0.06, astro: { x: 222, y: 215, raio: 62 }, claro: ['#f3b695', '#a98482', '#3a525b'], escuro: ['#8a7078', '#465a66', '#21393f'],
    neve: '#fff1dc', neveNaSombra: '#e0b49e', nevoa: '255,205,170', colina: ['#28434a', '#10222a'], arvore: '#16292f',
    chao: '#f0c9ae', feito: '#fff0de', buraco: '#7d6b6c', feltro: '#3b7362',
  },
]
/** Para a mesa da base, vista de perto no treino livre. */
export const coresDaBase = (m: Momento) => {
  const { claro, feltro, colina } = TONS[m]!
  return { borda: claro[0]!, lado: claro[1]!, feltro, chao: colina[1]! }
}
/** O céu da serra em cada etapa, para as faixas da lista de spots. */
export const noiteDo = (m: Momento) => TONS[m]!.noite

export interface Cena {
  /** Ver domain/serra.ts: os ombros da montanha seguem o range. */
  perfil: number[][]
  momento: Momento
  /** A parada em que a ficha está. */
  aqui: number
  /** A próxima parada, acesa; null com o spot dominado. */
  alvo: number | null
  /** As paradas que este spot tem, sem a largada. */
  paradas: number[]
}

export function desenharMontanha(tela: HTMLCanvasElement, { perfil, momento, aqui, alvo, paradas }: Cena): void {
  const t = preparar(tela)
  if (!t) return
  const { g, L, A, z } = t
  const { escala: s, dx, dy } = enquadrar(tela)
  const tom = TONS[momento]!
  const naTela = (x: number, y: number) => ({ x: dx + x * s, y: dy + y * s })

  g.fillStyle = '#0d1b20'
  g.fillRect(0, 0, L, A)
  pintarSerra(g, L, dy + 660 * s, [perfil], 0, tom.noite, {
    astro: { ...naTela(tom.astro.x, tom.astro.y), raio: tom.astro.raio * s },
    horizonte: naTela(0, HORIZONTE).y,
  })

  const [x0, x1] = [-dx / s, (L - dx) / s]
  const medidas = (c: CanvasRenderingContext2D) => c.setTransform(z * s, 0, 0, z * s, z * dx, z * dy)
  medidas(g)

  const degrade = (y0: number, y1: number, cores: string[]) => {
    const q = g.createLinearGradient(0, y0, 0, y1)
    cores.forEach((c, i) => q.addColorStop(i / (cores.length - 1), c))
    return q
  }
  const contorno = (p: Ponto[]) => {
    g.beginPath()
    p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
    g.closePath()
  }
  const forma = (p: Ponto[], cor: string | CanvasGradient) => {
    contorno(p)
    g.fillStyle = cor
    g.fill()
  }
  const elipse = (x: number, y: number, rx: number, ry: number, cor: string) => {
    g.beginPath()
    g.ellipse(x, y, rx, ry, 0, 0, 7)
    g.fillStyle = cor
    g.fill()
  }
  const nevoa = (x: number, y: number, rx: number, ry: number, forca: number) => {
    g.save()
    g.translate(x, y)
    g.scale(1, ry / rx)
    const q = g.createRadialGradient(0, 0, 0, 0, 0, rx)
    q.addColorStop(0, `rgba(${tom.nevoa},${forca})`)
    q.addColorStop(1, `rgba(${tom.nevoa},0)`)
    g.fillStyle = q
    g.fillRect(-rx, -rx, 2 * rx, 2 * rx)
    g.restore()
  }
  /** Desenha opaco à parte e aplica de uma vez, para as emendas não marcarem. */
  const aParte = (forca: number, desenhar: (h: CanvasRenderingContext2D) => void) => {
    const o = document.createElement('canvas')
    o.width = tela.width
    o.height = tela.height
    const h = o.getContext('2d')!
    medidas(h)
    desenhar(h)
    g.save()
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.globalAlpha = forca
    g.drawImage(o, 0, 0)
    g.restore()
  }

  nevoa(MEIO, 420, 330, 90, 0.3)
  aProximaSerra(forma, degrade, tom)
  nevoa(372, 372, 150, 84, 0.62)
  nevoa(350, 420, 170, 70, 0.5)

  const r = criarSorteador(21)
  const { corpo, sombra } = recorteDaMontanha(perfil, r, momento !== 1)
  forma(corpo, degrade(236, 640, tom.claro))
  g.save()
  contorno(corpo)
  g.clip()
  forma(sombra, degrade(236, 640, tom.escuro))
  for (let k = 0; k < 44; k++) forma(faceta(r), k % 5 < 3 ? 'rgba(6,16,26,.12)' : 'rgba(255,240,224,.07)')
  forma(NEVE, tom.neve)
  contorno(sombra)
  g.clip()
  forma(NEVE, tom.neveNaSombra)
  g.restore()
  if (momento === 3) {
    g.save()
    g.globalCompositeOperation = 'screen'
    const q = g.createRadialGradient(222, 216, 10, 222, 216, 230)
    q.addColorStop(0, 'rgba(255,214,160,.62)')
    q.addColorStop(1, 'rgba(255,190,140,0)')
    g.fillStyle = q
    g.fillRect(-20, 0, 480, 520)
    g.restore()
  }
  for (let x = 60; x > x0 - 230; x -= 280) nevoa(x, 604, 230, 46, 0.3)
  for (let x = 340; x < x1 + 220; x += 280) nevoa(x, 596, 220, 44, 0.34)

  // Colinas da frente, com árvores fora do caminho.
  const topo = (x: number) => 640 + Math.sin(x / 58) * 7 + Math.sin(x / 21 + 1) * 2.5 - Math.min(20, Math.abs(x - MEIO) * 0.06)
  const r3 = criarSorteador(8)
  const arvores = Math.round((46 * (x1 - x0)) / LARGURA)
  for (let k = 0; k < arvores; k++) {
    const x = x0 + r3() * (x1 - x0)
    const altura = 15 + r3() * 22
    if (Math.abs(x - 200) > 40) arvore(forma, x, topo(x) + 5, altura, tom.arvore)
  }
  const colina: Ponto[] = []
  for (let x = x0 - 5; x <= x1 + 5; x += 5) colina.push([x, topo(x)])
  forma([...colina, [x1 + 5, ALTURA + 300], [x0 - 5, ALTURA + 300]], degrade(632, 745, tom.colina))

  // O caminho inteiro, até a próxima serra; o que já foi andado é mais claro.
  const fita = (de: number, ate: number, cor: string, forca: number, { largura = 1, desce = 0, some = false } = {}) =>
    aParte(forca, (h) => {
      h.fillStyle = cor
      for (let i = de; i < ate; i++) {
        for (let k = 0; k < 4; k++) {
          const [a, b] = [CAMINHO[i]!, CAMINHO[i + 1]!]
          const [x, y] = [a[0] + ((b[0] - a[0]) * k) / 4, a[1] + ((b[1] - a[1]) * k) / 4]
          const w = larguraEm(y) * largura
          h.beginPath()
          h.ellipse(x, y + desce, w / 2, w * 0.3, 0, 0, 7)
          h.fill()
        }
      }
      if (!some) return
      h.globalCompositeOperation = 'destination-out'
      const q = h.createLinearGradient(345, 0, 398, 0)
      q.addColorStop(0, 'rgba(0,0,0,0)')
      q.addColorStop(1, '#000')
      h.fillStyle = q
      h.fillRect(345, 0, 80, ALTURA)
    })
  fita(FIM_DA_TRILHA, CAMINHO.length - 1, tom.chao, 0.5, { largura: 0.9, some: true })
  fita(0, FIM_DA_TRILHA - 1, '#06101a', 0.3, { largura: 1.16, desce: 2 })
  fita(0, FIM_DA_TRILHA - 1, tom.chao, 0.5)
  fita(0, LUGAR[aqui]!, tom.feito, 0.62)

  // As duas clareiras são do mesmo chão da trilha.
  for (const [[cx], lado] of [[BARRACA, -1], [MESA, 1]] as const) {
    aParte(0.3, (h) => {
      h.fillStyle = tom.chao
      h.beginPath()
      h.ellipse(cx, 702, 41, 10.5, 0, 0, 7)
      h.fill()
      for (const [x, y] of curva([[MEIO, 700], [MEIO + lado * 34, 706], [cx - lado * 38, 703], [cx, 702]])) {
        h.beginPath()
        h.ellipse(x, y, 5.5, 3.6, 0, 0, 7)
        h.fill()
      }
    })
  }
  barraca(g, forma, elipse, tom)
  mesa(g, elipse, tom)

  for (const i of paradas) {
    if (i === aqui) continue
    const [x, y] = PARADAS[i]!
    const w = larguraEm(y) * 0.62 + 6.5
    const h = w * 0.42
    elipse(x, y + 1.8, w + 1, h + 1, 'rgba(6,16,26,.42)')
    if (i === alvo) {
      g.save()
      g.shadowColor = '#ffab66'
      g.shadowBlur = 26 * z
      elipse(x, y, w * 1.18, h * 1.18, '#ffd2a0')
      g.restore()
      elipse(x, y, w * 0.86, h * 0.8, '#7a4a34')
    } else {
      elipse(x, y, w, h, i < aqui ? tom.feito : tom.chao)
      elipse(x, y, w * 0.72, h * 0.66, i < aqui ? tom.chao : tom.buraco)
    }
  }
  // A bandeira espera no cume até a ficha chegar perto dele.
  if (aqui < CUME && alvo !== CUME) {
    g.strokeStyle = tom.feito
    g.lineWidth = 1.6
    g.beginPath()
    g.moveTo(222, 245)
    g.lineTo(222, 215)
    g.stroke()
    forma([[222.6, 215], [241, 221], [222.6, 227.5]], tom.feito)
  }
  if (alvo !== null) pegadas(g, aqui, alvo, z)

  g.setTransform(z, 0, 0, z, 0, 0)
  const sombraDe = (y0: number, y1: number, cores: [string, string]) => {
    const q = g.createLinearGradient(0, y0, 0, y1)
    q.addColorStop(0, cores[0])
    q.addColorStop(1, cores[1])
    g.fillStyle = q
    g.fillRect(0, Math.max(0, y0 - 1), L, A)
  }
  sombraDe(dy + 730 * s, dy + 790 * s, ['rgba(13,27,32,0)', '#0d1b20'])
  const q = g.createLinearGradient(0, 0, 0, 150)
  q.addColorStop(0, 'rgba(8,18,26,.5)')
  q.addColorStop(1, 'rgba(8,18,26,0)')
  g.fillStyle = q
  g.fillRect(0, 0, L, 150)
}

type Forma = (p: Ponto[], cor: string | CanvasGradient) => void
type Elipse = (x: number, y: number, rx: number, ry: number, cor: string) => void
type Degrade = (y0: number, y1: number, cores: string[]) => CanvasGradient

/** Encosta quebrada em pedras entre dois pontos. */
const quebrar = (a: Ponto, b: Ponto, n: number, amplitude: number, r: Sorteador): Ponto[] =>
  Array.from({ length: n + 1 }, (_, i): Ponto => {
    const t = i / n
    const w = Math.sin(Math.PI * t) ** 0.5
    return [
      a[0] + (b[0] - a[0]) * t + (r() - 0.5) * amplitude * w,
      a[1] + (b[1] - a[1]) * t + (r() - 0.5) * amplitude * w + Math.sin(t * Math.PI) * 5 * (i % 2 ? 1 : -0.5),
    ]
  })

function aProximaSerra(forma: Forma, degrade: Degrade, tom: Tom) {
  const r = criarSorteador(4)
  forma(
    [...quebrar([250, 470], [366, 288], 9, 15, r), ...quebrar([366, 288], [470, 420], 6, 15, r), ...quebrar([470, 420], [640, 560], 8, 15, r), [640, 700], [250, 700]],
    degrade(280, 470, [tom.escuro[0]!, tom.escuro[1]!]),
  )
}

const NEVE: Ponto[] = [[222, 226], [300, 330], [282, 322], [272, 338], [258, 312], [248, 330], [238, 300], [226, 322], [216, 302], [204, 326], [194, 306], [180, 330], [170, 318], [150, 338]]
const ESPINHA: Ponto[] = [[222, 236], [232, 268], [218, 296], [246, 330], [232, 366], [262, 404], [246, 446], [284, 492], [268, 540], [308, 600], [300, 700]]

/** Os ombros sobem onde o range joga mais. A sombra cai do lado contrário ao sol ou à lua. */
function recorteDaMontanha(perfil: number[][], r: Sorteador, luzDaEsquerda: boolean): { corpo: Ponto[]; sombra: Ponto[] } {
  const joga = (x: number) => {
    const c = Math.max(0, Math.min(11.99, x * 12))
    const i = Math.floor(c)
    const media = (k: number) => perfil.reduce((soma, linha) => soma + linha[k]!, 0) / perfil.length
    return media(i) * (1 - (c - i)) + media(i + 1) * (c - i)
  }
  const ombro = (p: Ponto[]) =>
    p.map(([x, y]): Ponto => [x, y - (joga(Math.max(0, Math.min(1, x / LARGURA))) - 0.45) * 26 * Math.min(1, (y - 236) / 120)])
  const cume: Ponto = [222, 236]
  const esquerda = ombro(quebrar(cume, [-40, 610], 30, 12, r))
  const direita = ombro(quebrar(cume, [450, 600], 28, 12, r))
  return {
    corpo: [[-130, 690], ...esquerda.reverse(), ...direita, [560, 690], [560, 760], [-130, 760]],
    sombra: luzDaEsquerda
      ? [...ESPINHA, [600, 760], [600, 236]]
      : [...ESPINHA.map(([x, y]): Ponto => [444 - x - (y - 236) * 0.02, y]), [-160, 760], [-160, 236]],
  }
}

function faceta(r: Sorteador): Ponto[] {
  const lado = r() * 2 - 1
  const y = 290 + r() * 260
  const x = 222 + lado * (y - 236) * 0.66
  const comprida = 26 + r() * 62
  const q = lado * 0.62
  const larga = 3 + r() * 9
  return [
    [x, y],
    [x + larga * 0.5 + q * comprida * 0.5, y + comprida * 0.45],
    [x + q * comprida + larga * 0.3, y + comprida],
    [x + q * comprida * 0.55 - larga * 0.5, y + comprida * 0.5],
  ]
}

function arvore(forma: Forma, x: number, y: number, altura: number, cor: string) {
  for (let k = 0; k < 3; k++) {
    const w = altura * (0.15 + k * 0.055)
    const base = y - altura * 0.5 + k * altura * 0.24
    forma([[x, y - altura + k * altura * 0.22], [x - w, base], [x + w, base]], cor)
  }
  forma([[x - 1, y - 4], [x + 1, y - 4], [x + 1, y + 2], [x - 1, y + 2]], cor)
}

function barraca(g: CanvasRenderingContext2D, forma: Forma, elipse: Elipse, tom: Tom) {
  const [x, y] = BARRACA
  elipse(x + 2, y + 1, 27, 5, 'rgba(6,16,26,.35)')
  forma([[x - 5, y - 32], [x - 25, y], [x + 11, y]], tom.claro[0]!)
  forma([[x - 5, y - 32], [x + 11, y], [x + 27, y - 2], [x + 8, y - 29]], tom.claro[1]!)
  forma([[x - 5, y - 30], [x - 12, y], [x - 1, y]], '#ffd2a0')
  g.save()
  g.globalCompositeOperation = 'screen'
  const q = g.createRadialGradient(x - 6, y - 8, 0, x - 6, y - 8, 26)
  q.addColorStop(0, 'rgba(255,176,104,.34)')
  q.addColorStop(1, 'rgba(255,176,104,0)')
  g.fillStyle = q
  g.fillRect(x - 40, y - 40, 80, 60)
  g.restore()
}

function mesa(g: CanvasRenderingContext2D, elipse: Elipse, tom: Tom) {
  const [x, y] = MESA
  elipse(x, y + 1, 26, 5, 'rgba(6,16,26,.35)')
  g.strokeStyle = tom.escuro[0]!
  g.lineWidth = 3
  g.lineCap = 'round'
  for (const k of [-14, 14]) {
    g.beginPath()
    g.moveTo(x + k, y - 12)
    g.lineTo(x + k * 1.2, y)
    g.stroke()
  }
  elipse(x, y - 14, 29, 10.5, tom.claro[1]!)
  elipse(x, y - 17, 29, 10.5, tom.claro[0]!)
  elipse(x, y - 17, 24.5, 8, tom.feltro)
  g.save()
  g.fillStyle = 'rgba(255,248,236,.86)'
  g.translate(x, y - 20)
  g.transform(1, 0, -0.35, 1, 0, 0)
  g.fillRect(-6, 0, 5, 5.5)
  g.fillRect(1, 0, 5, 5.5)
  g.restore()
  elipse(x + 14, y - 15.5, 3.4, 1.9, '#a5633a')
  elipse(x + 14, y - 17, 3.4, 1.9, '#ffd2a0')
}

/** Pontos de luz da ficha até a próxima parada. */
function pegadas(g: CanvasRenderingContext2D, aqui: number, alvo: number, z: number) {
  const [ax, ay] = PARADAS[alvo]!
  g.save()
  g.shadowColor = '#ffb77a'
  g.shadowBlur = 8 * z
  g.fillStyle = '#ffe3c2'
  let andou = 0
  for (let i = LUGAR[aqui]! + 1; i < LUGAR[alvo]!; i++) {
    const [x, y] = CAMINHO[i]!
    andou += Math.hypot(x - CAMINHO[i - 1]![0], y - CAMINHO[i - 1]![1])
    const w = larguraEm(y)
    if (andou <= w * 0.55 + 9 || Math.hypot(x - ax, (y - ay) * 2) <= 24) continue
    andou = 0
    g.beginPath()
    g.ellipse(x, y, Math.max(1.6, w * 0.16), Math.max(1.3, w * 0.12), 0, 0, 7)
    g.fill()
  }
  g.restore()
}
