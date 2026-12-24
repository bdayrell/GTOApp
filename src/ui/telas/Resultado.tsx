import { leituraDaMira } from '../../domain/mira.ts'
import type { SessaoSalva } from '../../domain/progresso.ts'
import { maosParaEstudar, type Direcao, type MaoParaEstudar, type Motivo } from '../../domain/relatorio.ts'
import { erroMaisComum, resultadoDaSessao, type ErroMaisComum } from '../../domain/resultado.ts'
import { acaoDominante } from '../../domain/simplificacao.ts'
import { nomeDaAcao, type IdAcao, type Spot } from '../../domain/spot.ts'
import { textoDasFrequencias } from '../componentes/Frequencias.tsx'
import { IconeCaindo, IconeDoErro, IconeEstavel, IconeFechar, IconeProximo, IconeSubindo, IconeTempo } from '../componentes/Icones.tsx'
import { LinhaDaMao } from '../componentes/LinhaDaMao.tsx'
import { Mira } from '../componentes/Mira.tsx'
import { spotPorId, spots } from '../dados.ts'
import { plural, segundos } from '../formato.ts'

interface Props {
  sessao: SessaoSalva
  sessoes: SessaoSalva[]
  aviso?: string | undefined
  /** Ausente quando não houve erro. */
  aoEstudarErros?: (() => void) | undefined
  /** Ausente quando o range não tem borda. */
  aoDesafiar?: (() => void) | undefined
}

/** Fim do desafio e fim do estudo: quanto acertou, o erro mais comum, onde errou e o próximo passo. */
export function Resultado({ sessao, sessoes, aviso, aoEstudarErros, aoDesafiar }: Props) {
  const r = resultadoDaSessao(sessao, sessoes, spots)
  const desafio = sessao.modo === 'desafio'
  const umSpot = r.spots.length === 1 ? r.spots[0]! : null
  const onde = umSpot ? umSpot.name : plural(r.spots.length, 'spot', 'spots')

  const rever = maosParaEstudar(sessao.decisoes)
  const erro = erroMaisComum(sessao.decisoes, desafio ? r.hoje : null)

  const botoes = (classe: string) =>
    (aoEstudarErros || aoDesafiar) && (
      <div class={`pe ${classe}`}>
        {aoEstudarErros && (
          <button type="button" class="principal" onClick={aoEstudarErros}>
            Estudar os erros
          </button>
        )}
        {aoDesafiar && (
          <button type="button" class={aoEstudarErros ? 'secundario' : 'principal'} onClick={aoDesafiar}>
            {desafio ? 'Novo desafio' : 'Fazer desafio'}
          </button>
        )}
      </div>
    )

  return (
    <main class="resultado">
      <header class="topo">
        <h1>
          {desafio ? `Desafio: ${onde}` : 'Fim do estudo'}
        </h1>
        <a class="redondo" href="#/" aria-label="Fechar">
          <IconeFechar />
        </a>
      </header>
      <div class="rolar">
        <div class="colunas">
          <div class="conclusao">
            {aviso && <p class="aviso" role="alert">{aviso}</p>}
            <p class="acerto" role="group" aria-label={`${r.placar.acertos} de ${r.placar.maos} acertos`}>
              <b>
                {r.placar.acertos}
                <span>/{r.placar.maos}</span>
              </b>
              {r.diferenca !== null && <Tendencia diferenca={r.diferenca} />}
            </p>
            {desafio && !r.completo && <p class="complemento">Incompleto: não conta no acerto por desafio.</p>}
            {erro && <MaisComum erro={erro} />}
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

const Tendencia = ({ diferenca: d }: { diferenca: number }) => (
  <span
    class={`rumo ${d > 0 ? 'bom' : d < 0 ? 'ruim' : ''}`}
    role="img"
    aria-label={d === 0 ? 'Na sua média' : `${plural(Math.abs(d), 'ponto', 'pontos')} ${d > 0 ? 'acima' : 'abaixo'} da sua média`}
  >
    {d > 0 ? <IconeSubindo /> : d < 0 ? <IconeCaindo /> : <IconeEstavel />}
  </span>
)

const NOME_DO_ERRO: Record<Direcao, string> = {
  tight: 'Fold demais',
  loose: 'Mãos demais',
  passive: 'Call demais',
  aggressive: 'Raise demais',
}

/** O erro mais comum, com um ponto por erro: os cheios são os desse tipo. */
function MaisComum({ erro: { direcao, vezes, de } }: { erro: ErroMaisComum }) {
  if (!direcao) return null
  return (
    <p class="mais-comum" role="img" style={{ '--cor': `var(--${direcao})` }} aria-label={`Erro mais comum: ${NOME_DO_ERRO[direcao]}, ${vezes} de ${de}`}>
      <span class="selo">
        <IconeDoErro direcao={direcao} />
      </span>
      <b>{NOME_DO_ERRO[direcao]}</b>
      <span class="contas">
        {Array.from({ length: de }, (_, i) => (
          <i key={i} class={i < vezes ? 'cheia' : ''} />
        ))}
      </span>
    </p>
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
