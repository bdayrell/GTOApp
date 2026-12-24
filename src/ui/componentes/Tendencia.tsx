import { plural } from '../formato.ts'
import { IconeCaindo, IconeEstavel, IconeSubindo } from './Icones.tsx'

/** O acerto de hoje contra a sua média. */
export const Tendencia = ({ diferenca: d }: { diferenca: number }) => (
  <span
    class={`rumo ${d > 0 ? 'bom' : d < 0 ? 'ruim' : ''}`}
    role="img"
    aria-label={d === 0 ? 'Na sua média' : `${plural(Math.abs(d), 'ponto', 'pontos')} ${d > 0 ? 'acima' : 'abaixo'} da sua média`}
  >
    {d > 0 ? <IconeSubindo /> : d < 0 ? <IconeCaindo /> : <IconeEstavel />}
  </span>
)
