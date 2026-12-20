import { spots } from '../dados.ts'

export function Inicio() {
  return (
    <main>
      <h1>Treino pré-flop</h1>
      <ul class="lista">
        {spots.map((s) => (
          <li key={s.id}>
            <a class="linha" href={`#/spot/${s.id}`}>
              <span>
                <strong>{s.name}</strong>
                <small>{s.id}</small>
              </span>
              <span aria-hidden="true">→</span>
            </a>
          </li>
        ))}
      </ul>
    </main>
  )
}
