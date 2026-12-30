import { travarNaMira, type Mira as Dados } from '../../domain/mira.ts'

export interface PontoDaMira {
  mira: Dados
  nome: string
  /** O ponto da sua média, vazado. O outro é o da última sessão. */
  media?: boolean
}

/** Os dois pontos que o app compara, com os mesmos nomes em todas as telas. */
export const daUltimaEDaMedia = (ultima: Dados, media: Dados | null): PontoDaMira[] => [
  ...(media ? [{ mira: media, nome: 'sua média', media: true }] : []),
  { mira: ultima, nome: media ? 'última' : 'você' },
]

const CENTRO = 170
/** Pontos do desenho para 100% de diferença entre os lados. */
const ESCALA = 300
const MANCHA = { minima: 8, porErro: 150, maxima: 54 }
const LETRA = 9

const pontos = (n: number) => Math.round(Math.abs(n) * 100)
function lerPonto({ mira: m, nome }: PontoDaMira): string {
  const partes = [`${pontos(m.x)} pontos para ${m.x < 0 ? 'tight' : 'loose'}`]
  if (!m.soHorizontal) partes.push(`${pontos(m.y)} para ${m.y < 0 ? 'passive' : 'aggressive'}`)
  return `${nome}: ${partes.join(' e ')}`
}

interface Rotulo { x: number; y: number; ancora: 'middle' | 'start' | 'end' }
const caixaDo = (r: Rotulo, nome: string) => {
  const largura = nome.length * LETRA
  const x = r.ancora === 'middle' ? r.x - largura / 2 : r.ancora === 'start' ? r.x : r.x - largura
  return { x, y: r.y - 13, largura, altura: 16 }
}
const encostam = (a: ReturnType<typeof caixaDo>, b: ReturnType<typeof caixaDo>) =>
  a.x < b.x + b.largura && b.x < a.x + a.largura && a.y < b.y + b.altura && b.y < a.y + a.altura

/** O centro é o range. A posição diz para onde você erra; o tamanho da mancha, quanto você erra. */
export function Mira({ dados }: { dados: PontoDaMira[] }) {
  const marcas = dados.map((d) => ({
    ...d,
    x: CENTRO + travarNaMira(d.mira.x) * ESCALA,
    y: CENTRO - travarNaMira(d.mira.y) * ESCALA,
    raio: Math.min(MANCHA.maxima, MANCHA.minima + d.mira.erro * MANCHA.porErro),
  }))
  const media = marcas.find((m) => m.media)
  const ultima = marcas.find((m) => !m.media)

  const ocupadas: ReturnType<typeof caixaDo>[] = []
  const rotulos = marcas.map((m): Rotulo => {
    const { x, y, raio } = m
    const embaixo: Rotulo = { x, y: y + raio + 15, ancora: 'middle' }
    const aoLado = (direita: boolean): Rotulo => {
      const cabe = direita ? x + raio + 6 <= 294 : x - raio - 6 >= 46
      // Encostado na borda ficaria em cima de Tight ou Loose.
      if (!cabe) return embaixo
      return { x: direita ? x + raio + 6 : x - raio - 6, y: y + 5, ancora: direita ? 'start' : 'end' }
    }
    // Média e última vão para lados opostos e nunca se cruzam.
    if (media && ultima) return aoLado(ultima.x >= media.x !== (m === media))
    const opcoes: Rotulo[] = [
      { x, y: y - raio - 5, ancora: 'middle' },
      embaixo,
      aoLado(true),
      aoLado(false),
    ]
    const livre = opcoes.find((r) => !ocupadas.some((o) => encostam(o, caixaDo(r, m.nome)))) ?? opcoes[0]!
    ocupadas.push(caixaDo(livre, m.nome))
    return livre
  })

  return (
    <svg class="mira" viewBox="0 24 340 294" role="img" aria-label={dados.map(lerPonto).join('; ')}>
      <Alvo />
      {media && ultima && (
        <path class="caminho" d={`M${media.x} ${media.y}L${ultima.x} ${ultima.y}`} />
      )}
      {marcas.map((m, i) => (
        <g key={m.nome} class={m.media ? 'media' : 'ultima'}>
          <circle class="mancha" cx={m.x} cy={m.y} r={m.raio} />
          <circle class="voce" cx={m.x} cy={m.y} r="5" />
          <text class="forte" x={rotulos[i]!.x} y={rotulos[i]!.y} text-anchor={rotulos[i]!.ancora}>
            {m.nome}
          </text>
        </g>
      ))}
    </svg>
  )
}

const Alvo = () => (
  <>
    <circle class="anel" cx={CENTRO} cy={CENTRO} r="120" fill="#13262c" />
    <circle class="anel" cx={CENTRO} cy={CENTRO} r="90" fill="none" />
    <circle class="anel" cx={CENTRO} cy={CENTRO} r="60" fill="#1d383f" />
    <circle cx={CENTRO} cy={CENTRO} r="30" fill="var(--feltro)" />
    <path class="anel" d="M170 50V290M50 170H290" />
    <text x="170" y="40" text-anchor="middle" class="forte">Aggressive</text>
    <text x="170" y="311" text-anchor="middle" class="forte">Passive</text>
    <text x="2" y="158" class="forte">Tight</text>
    <text x="338" y="158" text-anchor="end" class="forte">Loose</text>
  </>
)

