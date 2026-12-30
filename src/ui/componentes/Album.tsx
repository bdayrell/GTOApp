import { PERSONAGENS, type Personagem } from '../../domain/personagem.ts'
import { plural } from '../formato.ts'
import { Bicho } from './Personagens.tsx'

/** Os bichos que já apareceram no fim dos seus treinos, e a silhueta dos que faltam. */
export const Album = ({ vezes }: { vezes: Record<Personagem, number> }) => (
  <section class="secao">
    <h2>Quem já sentou na mesa</h2>
    <ul class="bichos">
      {(Object.entries(PERSONAGENS) as [Personagem, string][]).map(([quem, nome]) => (
        <li key={quem} class={`${quem} ${vezes[quem] === 0 ? 'falta-ver' : ''}`}>
          <span class="roda">
            <Bicho quem={quem} />
            {vezes[quem] > 0 && <b aria-label={plural(vezes[quem], 'vez', 'vezes')}>{vezes[quem]}</b>}
          </span>
          {nome}
        </li>
      ))}
    </ul>
  </section>
)
