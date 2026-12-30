import { useMemo, useState } from 'preact/hooks'
import { queContam, spotsNaEvolucao } from '../../domain/contas.ts'
import { nomeDaDificuldade } from '../../domain/dificuldade.ts'
import type { Desafio, EstadoDoSpot } from '../../domain/jornada.ts'
import { TODAS_AS_MAOS, type Mao } from '../../domain/maos.ts'
import { progressoDoSpot, type SessaoSalva } from '../../domain/progresso.ts'
import { larguraDoRange, rangeEmTexto } from '../../domain/range-em-texto.ts'
import { chegadaDe, type SpotDeTreino } from '../../domain/spot-de-treino.ts'
import { rotuloDaAcao } from '../../domain/spot.ts'
import { plural, porcento } from '../formato.ts'
import { useLargo } from '../useLargo.ts'
import { Legenda, textoDasFrequencias } from './Frequencias.tsx'
import { Grade, pintura } from './Grade.tsx'
import { IconeEvolucao, IconeTreinar } from './Icones.tsx'
import { OutraVersao } from './OutraVersao.tsx'
import { PassosDoSpot } from './PassosDoSpot.tsx'

/** As faixas da lente Borda têm os nomes da Dificuldade. Mais longe que isso não pinta. */
const FAIXAS = [1, 2, 3].map(nomeDaDificuldade)
const LENTES = { range: 'Range', borda: 'Borda' }
type Lente = keyof typeof LENTES

interface Props {
  spot: SpotDeTreino
  sessoes: SessaoSalva[]
  /** Ausente em spot de fora da jornada. */
  estado: EstadoDoSpot | undefined
  /** Ausente enquanto o spot está na névoa. */
  aoTreinar: (() => void) | undefined
  aoTreinarPasso: (passo: Desafio) => void
}

/** O que é certo neste spot: a grade nas lentes Range e Borda, o range em texto e de onde ele veio. */
export function DetalheDoSpot({ spot, sessoes, estado, aoTreinar, aoTreinarPasso }: Props) {
  const largo = useLargo()
  const [mao, setMao] = useState<Mao | null>(null)
  const [lente, setLente] = useState<Lente>('range')
  const progresso = useMemo(() => progressoDoSpot(queContam(sessoes), spot), [sessoes, spot])

  const fora = (m: Mao) => chegadaDe(spot, m) === 0
  const texto = (m: Mao) => (fora(m) ? 'Você não abre esta mão' : textoDasFrequencias(spot, spot.simples[m]!))
  const noArquivo = (m: Mao) => (fora(m) ? texto(m) : textoDasFrequencias(spot, spot.grade[m]!))
  const difereDoArquivo = TODAS_AS_MAOS.some((m) => texto(m) !== noArquivo(m))
  const borda = (m: Mao) => {
    if (fora(m)) return texto(m)
    const nivel = spot.niveis[m]
    if (nivel == null) return 'Sem troca nesta família'
    return nivel === 1 ? 'Bem na troca de ação' : `A ${plural(nivel - 1, 'passo', 'passos')} da troca`
  }
  const historico = (m: Mao) => {
    const h = progresso.porMao[m]
    return h ? `Você errou ${h.erros} de ${h.vezes}` : 'Ainda não caiu sem o range aberto'
  }
  const pintar = {
    range: (m: Mao) => ({ ...pintura(spot, m), descricao: texto(m) }),
    borda: (m: Mao) => {
      const nivel = spot.niveis[m] ?? Infinity
      const naFaixa = nivel <= FAIXAS.length
      return {
        fundo: naFaixa ? `var(--nivel-${nivel})` : 'var(--painel)',
        classe: !naFaixa ? 'quieta' : nivel <= 2 ? 'clara' : '',
        descricao: borda(m),
      }
    },
  }

  return (
    <div class="detalhe">
      <div>
        <div class="lente" role="group" aria-label="O que ver na grade">
          {(Object.keys(LENTES) as Lente[]).map((l) => (
            <button key={l} type="button" aria-pressed={l === lente} onClick={() => setLente(l)}>
              {LENTES[l]}
            </button>
          ))}
        </div>
        <div class={`leitura ${difereDoArquivo ? 'alta' : ''}`} aria-live="polite">
          {mao ? (
            <>
              <b>{mao}</b>
              <p>
                {texto(mao)}
                <small>{lente === 'borda' ? borda(mao) : historico(mao)}</small>
                {noArquivo(mao) !== texto(mao) && <small>Antes de simplificar: {noArquivo(mao)}</small>}
              </p>
            </>
          ) : (
            <p>
              <strong>Joga {porcento(larguraDoRange(spot))} das mãos{spot.chegada && ' que abriu'}</strong>
              <small>{largo ? 'Passe o mouse' : 'Toque ou deslize o dedo'} na grade para ler cada mão</small>
            </p>
          )}
        </div>
        <Grade rotulo={`Range: ${spot.name}`} destaque={mao} aoTocar={setMao} aoPassar={setMao} celula={pintar[lente]} />
        {lente === 'range' ? (
          <Legenda spot={spot} />
        ) : (
          <ul class="legenda">
            {FAIXAS.map((nome, i) => (
              <li key={nome}>
                <i style={{ background: `var(--nivel-${i + 1})` }} />
                {nome}
              </li>
            ))}
          </ul>
        )}
      </div>
      <div>
        <div class="proximos">
          {aoTreinar ? (
            <button type="button" class="principal" onClick={aoTreinar}>
              <IconeTreinar />
              Treinar este spot
            </button>
          ) : (
            <p class="fechado">Abre quando você dominar o {estado!.espera!.name}.</p>
          )}
          {spotsNaEvolucao([spot], aoTreinar ? [spot] : [], sessoes).length > 0 && (
            <a class="secundario" href={`#/evolucao/${spot.id}`}>
              <IconeEvolucao />
              Ver minha evolução aqui
            </a>
          )}
        </div>
        {estado && estado.estado !== 'nevoa' && (
          <section class="em-texto">
            <h2>Na jornada</h2>
            <PassosDoSpot estado={estado} aoTreinar={aoTreinarPasso} />
          </section>
        )}
        <section class="em-texto">
          <h2>Em texto</h2>
          {spot.actions
            .filter((a) => a.id !== spot.default)
            .reverse()
            .map((a) => (
              <p key={a.id}>
                <b>{rotuloDaAcao(spot, a.id)}</b>
                {rangeEmTexto(spot.simples, a.id)
                  .split(', ')
                  .map((parte, i) => [i > 0 && ', ', <span key={parte}>{parte}</span>])}
              </p>
            ))}
        </section>
        <OutraVersao maos={progresso.maosDeOutraVersao} />
      </div>
    </div>
  )
}
