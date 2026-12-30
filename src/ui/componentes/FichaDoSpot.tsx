import { valorDaFicha } from '../../domain/jornada.ts'

/** Cor do disco, da lateral e dos detalhes, da mais baixa à mais alta, como numa mesa de cassino. */
const CORES: [corpo: string, lado: string, detalhe: string][] = [
  ['#2f639c', '#1c4270', '#f7efe2'],
  ['#23785a', '#165040', '#f7efe2'],
  ['#c0592f', '#7f3517', '#fdf0e2'],
  ['#2a2f3a', '#12151c', '#f7efe2'],
  ['#6a438f', '#432860', '#f7efe2'],
  ['#c99235', '#7d5518', '#fff6e4'],
  ['#b04a76', '#74294a', '#fdeef4'],
  ['#23828c', '#12545c', '#eefaf8'],
  ['#d8d0c0', '#7d7566', '#2a2f3a'],
]
const VALORES = [10, 25, 50, 100, 500, 1000, 5000, 25_000, 100_000]
export const coresDaFicha = (valor: number) => CORES[Math.max(0, VALORES.findLastIndex((v) => v <= valor))]!

const LASCAS = Array.from({ length: 8 }, (_, i) => i * 45)
const LATERAIS = [[7, 6], [29.5, 11], [59.5, 11], [87, 6]] as const
const VOLTA = 2 * Math.PI * 46

/** A ficha de um spot, em pé na trilha, na lista ou na mesa. Valor 0 = spot de fora da jornada, sem número. Com o Insane vencido, ela ganha um aro de ouro. */
export function FichaDoSpot({ valor, tamanho, insane = false }: { valor: number; tamanho: number; insane?: boolean }) {
  const [corpo, lado, detalhe] = coresDaFicha(valor)
  const texto = valorDaFicha(valor)
  const clara = valor >= 100_000
  return (
    <svg class="ficha-do-spot" width={tamanho} height={tamanho * 1.12} viewBox="0 0 100 112" aria-hidden="true">
      <path d="M1 50A49 49 0 0 0 99 50V61A49 49 0 0 1 1 61Z" fill={lado} />
      <g opacity=".5" fill={detalhe}>
        {LATERAIS.map(([x, w]) => {
          const alto = (px: number) => 50 + Math.sqrt(Math.max(0, 49 ** 2 - (px - 50) ** 2))
          return <path key={x} d={`M${x} ${alto(x)}L${x + w} ${alto(x + w)}V${alto(x + w) + 11}L${x} ${alto(x) + 11}Z`} />
        })}
      </g>
      <circle cx="50" cy="50" r="49" fill={corpo} />
      {LASCAS.map((g) => (
        <path key={g} d="M43 1.6A49 49 0 0 1 57 1.6L55 13.5A37 37 0 0 0 45 13.5Z" fill={detalhe} transform={`rotate(${g} 50 50)`} />
      ))}
      <circle cx="50" cy="50" r="33" fill="none" stroke={detalhe} stroke-width="1.6" stroke-dasharray="3 3.5" opacity=".8" />
      <circle cx="50" cy="50" r="28.5" fill={clara ? '#fbf7ee' : detalhe} />
      {valor > 0 && <Valor texto={texto} cor={clara ? detalhe : lado} />}
      {insane && <circle class="aro" cx="50" cy="50" r="52" fill="none" stroke="#ffd27a" stroke-width="7" />}
    </svg>
  )
}

/** Só o contorno: a mesma ficha, onde ela ainda vai chegar. */
export const FichaVazia = ({ valor, tamanho }: { valor: number; tamanho: number }) => (
  <svg class="ficha-do-spot" width={tamanho} height={tamanho} viewBox="0 0 100 100" aria-hidden="true">
    <circle cx="50" cy="50" r="47" fill="#1a1418" fill-opacity=".5" stroke="#ffd2a0" stroke-width="4" stroke-dasharray="21.9 15" stroke-dashoffset="11" />
    <circle cx="50" cy="50" r="33" fill="none" stroke="#ffd2a0" stroke-width="2" opacity=".55" />
    <Valor texto={valorDaFicha(valor)} cor="#ffe3c2" />
  </svg>
)

/** A ficha que ainda está sendo ganha: o anel enche a cada passo vencido. */
export function FichaEmAndamento({ valor, tamanho, parte }: { valor: number; tamanho: number; parte: number }) {
  const [corpo] = coresDaFicha(valor)
  return (
    <svg class="ficha-do-spot" width={tamanho} height={tamanho} viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="46" fill="#0d1b20" stroke="#ffffff38" stroke-width="8" />
      <circle
        cx="50"
        cy="50"
        r="46"
        fill="none"
        stroke={`color-mix(in oklab, ${corpo} 72%, #fff)`}
        stroke-width="8"
        stroke-dasharray={`${parte * VOLTA} ${VOLTA}`}
        transform="rotate(-90 50 50)"
      />
      <Valor texto={valorDaFicha(valor)} cor="#f6f0e8" />
    </svg>
  )
}

const Valor = ({ texto, cor }: { texto: string; cor: string }) => (
  <text x="50" y="51.5" text-anchor="middle" dominant-baseline="central" font-size={[0, 34, 32, 26, 21][texto.length]} font-weight="800" letter-spacing="-.03em" fill={cor}>
    {texto}
  </text>
)
