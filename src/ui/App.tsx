import dados from 'virtual:dados'
import { lerResumo } from '../domain/spot.ts'

const spots = dados.spots.map((s) => lerResumo(s.arquivo, s.conteudo))

export function App() {
  return (
    <main>
      <h1>Treino pré-flop</h1>
      <ul>
        {spots.map((s) => (
          <li key={s.id}>
            <strong>{s.name}</strong>
            <br />
            <small>{s.id}</small>
          </li>
        ))}
      </ul>
    </main>
  )
}
