import { leituraDaMira } from '../../domain/mira.ts'
import { nomeDoPasso, type Avaliacao, type Desafio } from '../../domain/jornada.ts'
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
import { daUltimaEDaMedia, Mira } from '../componentes/Mira.tsx'
import { spotPorId, spots } from '../dados.ts'
import { plural, segundos } from '../formato.ts'

/** Resultados que já fizeram a conta na frente de você. */
const revelados = new Set<string>()

interface Props {
  sessao: SessaoSalva
  sessoes: SessaoSalva[]
  aviso?: string | undefined
  comErros: boolean
  /** Os erros e, se são poucos, os acertos sem firmeza. Ausente quando não há o que rever. */
  aoRever?: (() => void) | undefined
  /** O mesmo treino outra vez. Ausente quando o range não tem mais como repetir. */
  aoTreinarDeNovo?: (() => void) | undefined
  /** Quando a sessão foi um passo da jornada jogado até o fim. */
  passo?: PassoJogado | undefined
}

export interface PassoJogado {
  nome: string
  avaliacao: Avaliacao
  /** O nome do spot, quando era o último passo dele. */
  dominou?: string | undefined
  /** Ausente em quem não venceu. */
  proximo?: { texto: string; aoIr: () => void } | undefined
}

/** Uma linha: venceu, ou o que faltou para vencer. */
function contaDoPasso({ nome, avaliacao: a, dominou }: PassoJogado): string {
  if (a.venceu) return dominou ? `${dominou} dominado!` : `${nome}: passou!`
  const falta = Math.max(a.faltaram, a.faltaramNoNovo)
  const onde = a.faltaramNoNovo > a.faltaram ? ' no spot novo' : ''
  return `${falta === 1 ? 'Faltou 1 acerto' : `Faltaram ${falta} acertos`}${onde} para passar.`
}

/** Fim do desafio e fim do estudo: quanto acertou, o erro mais comum, onde errou e o próximo passo. */
export function Resultado({ sessao, sessoes, aviso, comErros, aoRever, aoTreinarDeNovo, passo }: Props) {
  const r = resultadoDaSessao(sessao, sessoes, spots)
  const desafio = sessao.modo === 'desafio'
  const umSpot = r.spots.length === 1 ? r.spots[0]! : null
  const onde = umSpot ? umSpot.name : r.spots.length === 0 ? 'spot que saiu do app' : plural(r.spots.length, 'spot', 'spots')

  // Um desafio antigo pode ter mãos de um spot que saiu do app: sem o range, não há o que rever.
  const rever = maosParaEstudar(sessao.decisoes).filter((m) => spotPorId.has(m.spot))
  const ficha = fichaDoJogador(sessao.decisoes, r.ultima)

  const doPasso = sessao.passo && spotPorId.get(sessao.passo.spot)
  const titulo = doPasso
    ? `${nomeDoPasso(sessao.passo!.passo as Desafio)}: ${doPasso.name}`
    : sessao.tipo === 'reforco'
      ? 'Fim do reforço'
      : desafio
        ? `Desafio ${nomeDaDificuldade(dificuldadeDe(sessao))}: ${onde}`
        : 'Fim do estudo'

  // Quem venceu um passo segue em frente; os erros ficam para quem quiser.
  const segue = passo?.proximo
  const botoes = (classe: string) =>
    (segue || aoRever || aoTreinarDeNovo) && (
      <div class={`pe ${classe}`}>
        {segue && (
          <button type="button" class="principal" onClick={segue.aoIr}>
            {segue.texto}
          </button>
        )}
        {aoRever && (
          <button type="button" class={comErros && !segue ? 'principal' : 'secundario'} onClick={aoRever}>
            {comErros ? 'Estudar os erros' : 'Rever acertos'}
          </button>
        )}
        {aoTreinarDeNovo && !(segue && aoRever) && (
          <button type="button" class={comErros || segue ? 'secundario' : 'principal'} onClick={aoTreinarDeNovo}>
            Treinar de novo
          </button>
        )}
      </div>
    )

  return (
    <main class="resultado">
      <header class="topo">
        <h1>
          {titulo}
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
            {passo && <p class={`conta-do-passo ${passo.avaliacao.venceu ? 'venceu' : ''}`}>{contaDoPasso(passo)}</p>}
            {botoes('so-largo')}
          </div>
          {r.ultima && (
            <section class="secao">
              {r.ultima.veredito !== null && <Mira dados={daUltimaEDaMedia(r.ultima, r.media)} />}
              {r.ultima.veredito === null && <p class="sub">{leituraDaMira(r.ultima)}</p>}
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
