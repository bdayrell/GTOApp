import { useMemo, useState } from 'preact/hooks'
import { nomeDaDificuldade } from '../../domain/dificuldade.ts'
import { soDesafios } from '../../domain/evolucao.ts'
import { TODAS_AS_MAOS, type Mao } from '../../domain/maos.ts'
import { progressoDoSpot, type SessaoSalva } from '../../domain/progresso.ts'
import { larguraDoRange, rangeEmTexto } from '../../domain/range-em-texto.ts'
import type { SpotDeTreino } from '../../domain/spot-de-treino.ts'
import { rotuloDaAcao } from '../../domain/spot.ts'
import { plural, porcento } from '../formato.ts'
import { useLargo } from '../useLargo.ts'
import { Legenda, textoDasFrequencias } from './Frequencias.tsx'
import { Grade, fundoDaMao } from './Grade.tsx'
import { IconeEvolucao, IconeTreinar } from './Icones.tsx'
import { OutraVersao } from './OutraVersao.tsx'

/** As faixas da lente Borda têm os nomes da Dificuldade. Mais longe que isso não pinta. */
const FAIXAS = [1, 2, 3].map(nomeDaDificuldade)
const LENTES = { range: 'Range', borda: 'Borda' }
type Lente = keyof typeof LENTES

interface Props {
  spot: SpotDeTreino
  sessoes: SessaoSalva[]
  aoEstudar: () => void
}

/** O que é certo neste spot: a grade nas lentes Range e Borda, o range em texto e de onde ele veio. */
export function DetalheDoSpot({ spot, sessoes, aoEstudar }: Props) {
  const largo = useLargo()
  const [mao, setMao] = useState<Mao | null>(null)
  const [lente, setLente] = useState<Lente>('range')
  const progresso = useMemo(() => progressoDoSpot(soDesafios(sessoes), spot), [sessoes, spot])

  const texto = (m: Mao) => textoDasFrequencias(spot, spot.simples[m]!)
  const noArquivo = (m: Mao) => textoDasFrequencias(spot, spot.grade[m]!)
  const difereDoArquivo = TODAS_AS_MAOS.some((m) => texto(m) !== noArquivo(m))
  const borda = (m: Mao) => {
    const nivel = spot.niveis[m]
    if (nivel == null) return 'Sem troca nesta família'
    return nivel === 1 ? 'Bem na troca de ação' : `A ${plural(nivel - 1, 'passo', 'passos')} da troca`
  }
  const desafio = (m: Mao) => {
    const h = progresso.porMao[m]
    return h ? `Você errou ${h.erros} de ${h.vezes} nos desafios` : 'Ainda não caiu num desafio'
  }
  const pintar = {
    range: (m: Mao) => ({
      fundo: fundoDaMao(spot.simples[m]!),
      classe: spot.simples[m]!.fold === 1 ? 'quieta' : '',
      descricao: texto(m),
    }),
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
                <small>{lente === 'borda' ? borda(mao) : desafio(mao)}</small>
                {noArquivo(mao) !== texto(mao) && <small>Antes de simplificar: {noArquivo(mao)}</small>}
              </p>
            </>
          ) : (
            <p>
              <strong>Joga {porcento(larguraDoRange(spot))} das mãos</strong>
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
          <button type="button" class="principal" onClick={aoEstudar}>
            <IconeTreinar />
            Estudar este spot
          </button>
          <a class="secundario" href={`#/evolucao/${spot.id}`}>
            <IconeEvolucao />
            Ver minha evolução aqui
          </a>
        </div>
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
        <p class="fonte">
          Fonte: {spot.source} (versão {spot.version})
        </p>
      </div>
    </div>
  )
}
