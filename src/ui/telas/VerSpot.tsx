import { useState } from 'preact/hooks'
import type { Mao } from '../../domain/maos.ts'
import type { SpotDeTreino } from '../../domain/spot-de-treino.ts'
import { Legenda, textoDasFrequencias } from '../componentes/Frequencias.tsx'
import { Grade, fundoDaMao } from '../componentes/Grade.tsx'
import { Opcoes } from '../componentes/Opcoes.tsx'
import { Topo } from '../componentes/Topo.tsx'

const CORES_DE_NIVEL = ['--nivel-1', '--nivel-2', '--nivel-3', '--painel']
const corDoNivel = (n: number | null) => `var(${CORES_DE_NIVEL[Math.min(n ?? 4, 4) - 1]})`

export function VerSpot({ spot }: { spot: SpotDeTreino }) {
  const [mao, setMao] = useState<Mao | null>(null)
  const [visao, setVisao] = useState<'acoes' | 'niveis'>('acoes')

  const texto = (m: Mao) => textoDasFrequencias(spot, spot.simples[m]!)
  const nivel = (m: Mao) => (spot.niveis[m] === null ? 'sem borda' : `nível de borda ${spot.niveis[m]}`)
  const original = mao && textoDasFrequencias(spot, spot.grade[mao]!)

  return (
    <main>
      <Topo titulo={spot.name} voltar="#/spots" />
      <Opcoes
        rotulo="O que pintar na grade"
        valor={visao}
        aoMudar={setVisao}
        opcoes={[
          { valor: 'acoes', texto: 'Ações' },
          { valor: 'niveis', texto: 'Níveis de borda' },
        ]}
      />
      {visao === 'acoes' ? (
        <Legenda spot={spot} />
      ) : (
        <ul class="legenda">
          {['1 (borda)', '2', '3', '4 ou mais'].map((t, i) => (
            <li key={t}>
              <i style={{ background: corDoNivel(i + 1) }} />
              {t}
            </li>
          ))}
        </ul>
      )}
      <Grade
        rotulo={`Range: ${spot.name}`}
        destaque={mao}
        aoTocar={setMao}
        celula={(m) =>
          visao === 'acoes'
            ? { fundo: fundoDaMao(spot.simples[m]!), descricao: texto(m) }
            : { fundo: corDoNivel(spot.niveis[m]!), classe: (spot.niveis[m] ?? 9) <= 2 ? 'clara' : '', descricao: nivel(m) }
        }
      />
      <div class="detalhe" aria-live="polite">
        {mao ? (
          <>
            <strong>{mao}</strong> {texto(mao)} · {nivel(mao)}
            {original !== texto(mao) && <small class="bloco">No arquivo, antes de simplificar: {original}</small>}
          </>
        ) : (
          'Toque numa mão para ver as frequências.'
        )}
      </div>
      <p class="fonte">
        Fonte: {spot.source} (versão {spot.version})
      </p>
    </main>
  )
}
