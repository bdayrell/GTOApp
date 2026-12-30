import { criarSorteador } from '../domain/sorteio.ts'

type Cor = readonly [number, number, number]

/** Do alto ao horizonte. O entardecer é do estudo e a noite é do desafio. */
const PARADAS = [0, 0.38, 0.62, 0.8, 0.93, 1]
const CEU_DO_ENTARDECER: Cor[] = [[13, 27, 32], [23, 50, 59], [73, 80, 92], [169, 111, 105], [238, 159, 120], [255, 195, 148]]
const CEU_DA_NOITE: Cor[] = [[8, 15, 28], [13, 27, 48], [24, 48, 78], [45, 79, 116], [84, 124, 158], [128, 166, 192]]
const FRENTE: Cor = [13, 27, 32]
const HALO: [number, number][] = [[0, 0.8], [0.12, 0.44], [0.3, 0.19], [0.6, 0.05], [1, 0]]

const CRISTAS = 13
export const LARGURA_DE_DESKTOP = 860
/** Abaixo desta altura é a faixa do alto da Evolução, e não a paisagem do Início. */
const ALTURA_DO_VALE = 190

const misturar = (a: Cor, b: Cor, t: number): Cor => [0, 1, 2].map((i) => Math.round(a[i]! + (b[i]! - a[i]!) * t)) as unknown as Cor
const css = (c: Cor, alfa = 1) => `rgb(${c[0]} ${c[1]} ${c[2]} / ${alfa})`
const suave = (f: number) => f * f * (3 - 2 * f)

const tabela = (() => {
  const r = criarSorteador(5)
  return Array.from({ length: 512 }, r)
})()
function ruido(x: number): number {
  const i = Math.floor(x)
  const u = suave(x - i)
  return tabela[i & 511]! * (1 - u) + tabela[(i + 1) & 511]! * u
}
/** Recorte de pedra: cinco camadas de ruído, sempre igual para a mesma crista. */
function rugosidade(x: number, crista: number): number {
  let total = 0
  for (let o = 0, f = 1, a = 0.5; o < 5; o++, f *= 2.1, a *= 0.5) {
    total += a * (1 - Math.abs(2 * ruido(x * f + crista * 37.7 + o * 11) - 1))
  }
  return total
}

/** O recorte não muda ao deslizar: calcula uma vez por tamanho, para o dedo não esperar. */
interface Recorte { chave: string; pico: number[][]; chao: number[][] }
let recorte: Recorte | null = null
function recortar(pontos: number, largo: boolean): Recorte {
  const chave = `${pontos}/${largo}`
  if (recorte?.chave === chave) return recorte
  const porCrista = (f: (x: number, k: number) => number) =>
    Array.from({ length: CRISTAS }, (_, k) => Array.from({ length: pontos + 1 }, (_, n) => f(n / pontos, k)))
  recorte = {
    chave,
    pico: porCrista((x, k) => 0.12 + 0.88 * rugosidade(x * (largo ? 4.2 : 2.4), k) ** 1.7),
    chao: porCrista((x, k) => 0.07 * rugosidade(x * 5, k + 3)),
  }
  return recorte
}

/** O amanhecer de quem já chegou ao topo: mais claro que o entardecer. */
const CEU_DO_DIA: Cor[] = [[44, 84, 104], [86, 132, 146], [166, 170, 160], [238, 190, 148], [255, 214, 164], [255, 232, 196]]

/** Ajuste a tela ao tamanho dela em pontos de verdade. null quando ela ainda não tem tamanho. */
export function preparar(tela: HTMLCanvasElement): { g: CanvasRenderingContext2D; L: number; A: number; z: number } | null {
  const L = tela.clientWidth
  const A = tela.clientHeight
  if (!L || !A) return null
  const z = Math.min(devicePixelRatio || 1, 2)
  const [l, a] = [Math.round(L * z), Math.round(A * z)]
  if (tela.width !== l) tela.width = l
  if (tela.height !== a) tela.height = a
  const g = tela.getContext('2d')
  if (!g) return null
  g.setTransform(z, 0, 0, z, 0, 0)
  return { g, L, A, z }
}

/**
 * Desenha a serra. `perfis` tem um perfil (ver domain/serra.ts) por página do carrossel, `pos` é a página
 * com fração (1,5 = no meio do caminho entre a 1 e a 2) e `noite` vai de 0 (entardecer) a 1; negativo clareia o dia.
 */
export function desenharSerra(tela: HTMLCanvasElement, perfis: number[][][], pos: number, noite: number): void {
  const t = preparar(tela)
  if (t && perfis.length > 0) pintarSerra(t.g, t.L, t.A, perfis, pos, noite)
}

/** Onde ficam o sol ou a lua e o horizonte, quando não é a própria serra que decide. */
export interface Lugar {
  astro: { x: number; y: number; raio: number }
  horizonte: number
}

export function pintarSerra(g: CanvasRenderingContext2D, L: number, A: number, perfis: number[][][], pos: number, ceuDe: number, lugar?: Lugar): void {
  const noite = Math.max(0, ceuDe)
  const dia = Math.max(0, -ceuDe)
  const largo = innerWidth >= LARGURA_DE_DESKTOP
  const vale = A < ALTURA_DO_VALE
  const baixa = !largo && !vale && A < 300
  const horizonte = lugar?.horizonte ?? A * (vale ? 0.6 : largo ? 0.54 : baixa ? 0.84 : 0.66)
  const astro = lugar?.astro ?? {
    // Em janela estreita a lua recua para não ficar atrás do menu.
    x: vale && largo ? Math.min(L * 0.52, L - 580) : L * (vale ? 0.9 : largo ? 0.78 : baixa ? 0.9 : 0.76),
    y: horizonte - A * (vale ? 0.38 : largo ? 0.19 : baixa ? 0.03 : 0.085),
    raio: vale ? 12 : Math.max(20, A * 0.055),
  }

  const ceu = g.createLinearGradient(0, 0, 0, horizonte + 10)
  PARADAS.forEach((p, k) => ceu.addColorStop(p, css(misturar(misturar(CEU_DO_ENTARDECER[k]!, CEU_DO_DIA[k]!, dia), CEU_DA_NOITE[k]!, noite))))
  g.fillStyle = ceu
  g.fillRect(0, 0, L, A)

  if (noite > 0.02) {
    const r = criarSorteador(9)
    g.fillStyle = '#e8f0ff'
    for (let k = 0; k < 70; k++) {
      const [x, y, brilho] = [r() * L, r() * horizonte * 0.72, r()]
      const lado = brilho > 0.8 ? 2 : 1.2
      g.globalAlpha = noite * (0.2 + 0.6 * brilho) * (1 - y / horizonte)
      g.fillRect(x, y, lado, lado)
    }
    g.globalAlpha = 1
  }

  const halo = g.createRadialGradient(astro.x, astro.y, astro.raio * 0.4, astro.x, astro.y, astro.raio * 9)
  const corDoHalo = misturar([255, 207, 160], [150, 190, 230], noite)
  for (const [p, alfa] of HALO) halo.addColorStop(p, css(corDoHalo, alfa * (1 - 0.45 * noite)))
  g.fillStyle = halo
  g.fillRect(0, 0, L, A)
  g.fillStyle = css(misturar([255, 240, 216], [226, 236, 247], noite))
  g.beginPath()
  g.arc(astro.x, astro.y, astro.raio, 0, 7)
  g.fill()

  const longe = misturar([206, 136, 118], [74, 108, 142], noite)
  const meio = misturar([58, 84, 92], [32, 58, 86], noite)
  const clarao = misturar([196, 132, 116], [96, 134, 168], noite)
  const i = Math.max(0, Math.min(perfis.length - 1, Math.floor(pos)))
  const passo = Math.max(0, Math.min(1, pos - i))
  const de = perfis[i]!
  const para = perfis[i + 1] ?? de
  const pontos = Math.min(220, Math.max(90, Math.floor(L / 5)))
  const { pico, chao } = recortar(pontos, largo)

  for (let k = 0; k < CRISTAS; k++) {
    const q = k / (CRISTAS - 1)
    const base = horizonte + (A - horizonte) * q ** 1.15 * 0.98 + A * 0.035
    const altura = A * (vale ? 0.5 : largo ? 0.3 : baixa ? 0.16 : 0.25) * (1 - 0.55 * q) * (k ? 1 : 0.72)
    const cor = q < 0.45 ? misturar(longe, meio, q / 0.45) : misturar(meio, FRENTE, (q - 0.45) / 0.55)
    g.beginPath()
    g.moveTo(0, A)
    for (let n = 0; n <= pontos; n++) {
      const u = (n / pontos) * (CRISTAS - 1)
      const c = Math.min(CRISTAS - 2, Math.floor(u))
      const e = suave(u - c)
      const joga = (p: number[][]) => p[k]![c]! * (1 - e) + p[k]![c + 1]! * e
      const quanto = joga(de) * (1 - passo) + joga(para) * passo
      g.lineTo((n / pontos) * L, base - altura * (quanto * pico[k]![n]! + chao[k]![n]!))
    }
    g.lineTo(L, A)
    g.closePath()
    const tinta = g.createLinearGradient(0, base - altura, 0, base + A * 0.06)
    tinta.addColorStop(0, css(cor))
    tinta.addColorStop(1, css(k < 9 ? misturar(cor, clarao, 0.3 * (1 - q)) : FRENTE))
    g.fillStyle = tinta
    g.fill()
  }
}
