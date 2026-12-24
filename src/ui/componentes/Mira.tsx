import { travarNaMira, type Mira as Dados } from '../../domain/mira.ts'

export interface PontoDaMira {
  mira: Dados
  nome: string
  /** O ponto de antes, vazado. O outro é o de agora. */
  antes?: boolean
}

const CENTRO = 170
/** Pontos do desenho para 100% de diferença entre os lados. */
const ESCALA = 300
const MANCHA = { minima: 8, porErro: 150, maxima: 54 }
const LETRA = 9
const MEIA_ALTURA = 124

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
  const reta = dados.every((d) => d.mira.soHorizontal)
  const meio = reta ? 62 : CENTRO
  const marcas = dados.map((d) => ({
    ...d,
    x: CENTRO + travarNaMira(d.mira.x) * ESCALA,
    y: meio - travarNaMira(d.mira.y) * ESCALA,
    raio: Math.min(MANCHA.maxima, MANCHA.minima + d.mira.erro * MANCHA.porErro),
  }))
  const antes = marcas.find((m) => m.antes)
  const agora = marcas.find((m) => !m.antes)

  const ocupadas: ReturnType<typeof caixaDo>[] = []
  const rotulos = marcas.map((m): Rotulo => {
    const { x, y, raio } = m
    const aoLado = (direita: boolean): Rotulo => ({
      x: direita ? Math.min(x + raio + 6, 294) : Math.max(x - raio - 6, 46),
      y: y + 5,
      ancora: direita ? 'start' : 'end',
    })
    // Antes e agora vão para lados opostos e nunca se cruzam.
    if (antes && agora) return aoLado(agora.x >= antes.x !== (m === antes))
    const opcoes: Rotulo[] = [
      { x, y: y - raio - 5, ancora: 'middle' },
      { x, y: y + raio + 15, ancora: 'middle' },
      aoLado(true),
      aoLado(false),
    ]
    const livre = opcoes.find((r) => !ocupadas.some((o) => encostam(o, caixaDo(r, m.nome)))) ?? opcoes[0]!
    ocupadas.push(caixaDo(livre, m.nome))
    return livre
  })

  return (
    <svg class="mira" viewBox={`0 0 340 ${reta ? MEIA_ALTURA : 340}`} role="img" aria-label={dados.map(lerPonto).join('; ')}>
      {reta ? <Linha /> : <Alvo />}
      {antes && agora && (
        <path class="caminho" d={`M${antes.x} ${antes.y}L${agora.x} ${agora.y}`} />
      )}
      {marcas.map((m, i) => (
        <g key={m.nome} class={m.antes ? 'antes' : 'agora'}>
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
    <text x="170" y="16" text-anchor="middle"><tspan class="forte">Aggressive</tspan> aumenta demais</text>
    <text x="170" y="333" text-anchor="middle"><tspan class="forte">Passive</tspan> só paga</text>
    <text x="2" y="40" class="forte">Tight</text>
    <text x="2" y="57">folda demais</text>
    <text x="338" y="40" text-anchor="end" class="forte">Loose</text>
    <text x="338" y="57" text-anchor="end">joga demais</text>
  </>
)

/** Sem call só existe tight e loose: a mira vira uma linha. */
const Linha = () => (
  <>
    <path class="regua" d="M34 62H306M80 55V69M110 55V69M230 55V69M260 55V69" />
    <rect x="140" y="44" width="60" height="36" rx="18" fill="var(--feltro)" />
    <text x="6" y="22" class="forte">Tight</text>
    <text x="334" y="22" text-anchor="end" class="forte">Loose</text>
    <text x="6" y="112">folda demais</text>
    <text x="334" y="112" text-anchor="end">joga demais</text>
    <text x="170" y="112" text-anchor="middle">range</text>
  </>
)
