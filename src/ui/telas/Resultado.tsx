import { leituraDaMira } from '../../domain/mira.ts'
import type { SessaoSalva } from '../../domain/progresso.ts'
import { maosParaEstudar, type MaoParaEstudar, type Motivo } from '../../domain/relatorio.ts'
import { resultadoDaSessao } from '../../domain/resultado.ts'
import { acaoDominante } from '../../domain/simplificacao.ts'
import { nomeDaAcao, type IdAcao, type Spot } from '../../domain/spot.ts'
import { dificuldadeDe, nomeDaDificuldade } from '../../domain/dificuldade.ts'
import { fichaDoJogador } from '../../domain/personagem.ts'
import { Ficha } from '../componentes/Ficha.tsx'
import { textoDasFrequencias } from '../componentes/Frequencias.tsx'
import { IconeFechar, IconeProximo, IconeTempo } from '../componentes/Icones.tsx'
import { LinhaDaMao } from '../componentes/LinhaDaMao.tsx'
import { Mira } from '../componentes/Mira.tsx'
import { spotPorId, spots } from '../dados.ts'
import { plural, segundos } from '../formato.ts'

/** Resultados que já fizeram a conta na frente de você. */
const revelados = new Set<string>()

interface Props {
  sessao: SessaoSalva
  sessoes: SessaoSalva[]
  aviso?: string | undefined
  /** Ausente quando não houve erro. */
  aoEstudarErros?: (() => void) | undefined
  /** O mesmo treino outra vez. Ausente quando o range não tem mais como repetir. */
  aoTreinarDeNovo?: (() => void) | undefined
}

/** Fim do desafio e fim do estudo: quanto acertou, o erro mais comum, onde errou e o próximo passo. */
export function Resultado({ sessao, sessoes, aviso, aoEstudarErros, aoTreinarDeNovo }: Props) {
  const r = resultadoDaSessao(sessao, sessoes, spots)
  const desafio = sessao.modo === 'desafio'
  const umSpot = r.spots.length === 1 ? r.spots[0]! : null
  const onde = umSpot ? umSpot.name : r.spots.length === 0 ? 'spot que saiu do app' : plural(r.spots.length, 'spot', 'spots')

  // Um desafio antigo pode ter mãos de um spot que saiu do app: sem o range, não há o que rever.
  const rever = maosParaEstudar(sessao.decisoes).filter((m) => spotPorId.has(m.spot))
  const ficha = fichaDoJogador(sessao.decisoes, desafio ? r.hoje : null)

  const botoes = (classe: string) =>
    (aoEstudarErros || aoTreinarDeNovo) && (
      <div class={`pe ${classe}`}>
        {aoEstudarErros && (
          <button type="button" class="principal" onClick={aoEstudarErros}>
            Estudar os erros
          </button>
        )}
        {aoTreinarDeNovo && (
          <button type="button" class={aoEstudarErros ? 'secundario' : 'principal'} onClick={aoTreinarDeNovo}>
            Treinar de novo
          </button>
        )}
      </div>
    )

  return (
    <main class="resultado">
      <header class="topo">
        <h1>
          {desafio ? `Desafio ${nomeDaDificuldade(dificuldadeDe(sessao))}: ${onde}` : 'Fim do estudo'}
        </h1>
        <a class="redondo" href="#/" aria-label="Fechar">
          <IconeFechar />
        </a>
      </header>
      <div class="rolar">
        <div class="colunas">
          <div class="conclusao">
            {aviso && <p class="aviso" role="alert">{aviso}</p>}
            {ficha ? (
              <Ficha ficha={ficha} placar={r.placar} diferenca={r.diferenca} revelar={!revelados.has(sessao.id)} aoRevelar={() => revelados.add(sessao.id)} />
            ) : (
              <p class="acerto" role="group" aria-label={`${r.placar.acertos} de ${r.placar.maos} acertos`}>
                <b>
                  {r.placar.acertos}
                  <span>/{r.placar.maos}</span>
                </b>
              </p>
            )}
            {desafio && !r.completo && <p class="complemento">Incompleto: não conta no acerto por desafio.</p>}
            {botoes('so-largo')}
          </div>
          {desafio && r.hoje && (
            <section class="secao">
              {r.hoje.veredito !== null && (
                <Mira dados={[...(r.antes ? [{ mira: r.antes, nome: 'antes', antes: true }] : []), { mira: r.hoje, nome: 'hoje' }]} />
              )}
              {r.hoje.veredito === null && <p class="sub">{leituraDaMira(r.hoje)}</p>}
            </section>
          )}
          {rever.length > 0 && <MaosParaRever maos={rever} comSpot={!umSpot} />}
        </div>
      </div>
      {botoes('so-celular')}
    </main>
  )
}

const TITULO: Record<Motivo, string> = {
  grosseiro: 'Erro grosseiro',
  marginal: 'Erro marginal',
  aceita: 'Ação aceita',
  lento: 'Acerto lento',
}

/** Só dois grupos, erros e acertos. A barra de cor diz a gravidade; tocar na mão mostra onde ela fica no range. */
function MaosParaRever({ maos, comSpot }: { maos: MaoParaEstudar[]; comSpot: boolean }) {
  const erros = maos.filter((m) => m.erros > 0)
  const acertos = maos.filter((m) => m.erros === 0)
  return (
    <section class="secao rever">
      {erros.length > 0 && <Grupo nome="Erros" maos={erros} comSpot={comSpot} />}
      {acertos.length > 0 && <Grupo nome="Acertos para rever" maos={acertos} comSpot={comSpot} />}
    </section>
  )
}

const Grupo = ({ nome, maos, comSpot }: { nome: string; maos: MaoParaEstudar[]; comSpot: boolean }) => (
  <>
    <h2>
      {nome} <small>{maos.length}</small>
    </h2>
    <ul>
      {maos.map((m) => {
        const spot = spotPorId.get(m.spot)!
        return (
          <li key={`${m.spot}/${m.mao}`}>
            <details class={m.motivo}>
              <summary aria-label={`${m.mao}, ${TITULO[m.motivo]}`}>
                <b class="mao">{m.mao}</b>
                {m.motivo === 'lento' ? (
                  <span class="tempo">
                    <IconeTempo />
                    {segundos(m.ms)}
                  </span>
                ) : (
                  <span class="troca">
                    {m.acoesErradas.map((a) => (
                      <Acao key={a} spot={spot} acao={a} classe={m.erros > 0 ? 'errada' : 'menor'} />
                    ))}
                    <IconeProximo />
                    <Acao spot={spot} acao={acaoDominante(spot.simples[m.mao]!)} classe="certa" />
                  </span>
                )}
                {comSpot && <small class="spot">{spot.name}</small>}
              </summary>
              <p>
                {TITULO[m.motivo]}. Range: {textoDasFrequencias(spot, spot.simples[m.mao]!)}
              </p>
              <LinhaDaMao spot={spot} mao={m.mao} />
            </details>
          </li>
        )
      })}
    </ul>
  </>
)

const Acao = ({ spot, acao, classe }: { spot: Spot; acao: IdAcao; classe: string }) => {
  const nome = nomeDaAcao(spot, acao)
  return (
    <span class={`feita ${classe}`} style={{ '--cor': `var(--${acao})` }}>
      {nome[0]!.toUpperCase() + nome.slice(1)}
    </span>
  )
}
