import { maosDaSemana } from '../../domain/inicio.ts'
import type { SessaoSalva } from '../../domain/progresso.ts'
import { plural } from '../formato.ts'

/** Com esta quantidade a barrinha do dia fica cheia. */
const MAOS_DO_DIA_CHEIO = 33

export function Semana({ sessoes }: { sessoes: SessaoSalva[] }) {
  const semana = maosDaSemana(sessoes, Date.now())
  return (
    <section class="secao semana">
      <div>
        <h2>Sua semana</h2>
        <p class="sub">
          {semana.maos === 0 ? 'Nenhuma mão ainda.' : `${plural(semana.maos, 'mão', 'mãos')} em ${plural(semana.diasJogados, 'dia', 'dias')}`}
        </p>
      </div>
      <ol aria-hidden="true">
        {semana.dias.map((d, i) => (
          <li key={i}>
            <i style={{ '--h': `${Math.min(100, (d.maos / MAOS_DO_DIA_CHEIO) * 100)}%` }} />
            {d.letra}
          </li>
        ))}
      </ol>
    </section>
  )
}
