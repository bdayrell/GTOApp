import type { ComponentChildren } from 'preact'
import type { Mao } from '../../domain/maos.ts'
import { leituraDaMira } from '../../domain/mira.ts'
import type { SessaoSalva } from '../../domain/progresso.ts'
import { relatorioDaSessao, type MaoParaEstudar } from '../../domain/relatorio.ts'
import { conclusao, resultadoDaSessao, type ResultadoDaSessao } from '../../domain/resultado.ts'
import { nomeDaAcao } from '../../domain/spot.ts'
import type { Tendencia } from '../../domain/tendencia.ts'
import { textoDasFrequencias } from '../componentes/Frequencias.tsx'
import { IconeFechar } from '../componentes/Icones.tsx'
import { LinhaDaMao } from '../componentes/LinhaDaMao.tsx'
import { MapaDeErros } from '../componentes/MapaDeErros.tsx'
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

/** Fim do desafio e fim do estudo: a conclusão em uma frase, onde errou e o próximo passo. */
export function Resultado({ sessao, sessoes, aviso, aoEstudarErros, aoDesafiar }: Props) {
  const r = resultadoDaSessao(sessao, sessoes, spots)
  const desafio = sessao.modo === 'desafio'
  const umSpot = r.spots.length === 1 ? r.spots[0]! : null
  const onde = umSpot ? umSpot.name : plural(r.spots.length, 'spot', 'spots')

  const rever = relatorioDaSessao(sessao.decisoes, spots).estudar
  const mostraMapa = umSpot !== null && r.mapa !== null && r.placar.erros > 0
  // No desafio de um spot o mapa já mostra os erros; sem mapa, vem a lista.
  const mostraLista = rever.length > 0 && !(desafio && mostraMapa)

  const descrever = (m: Mao) => {
    const minhas = sessao.decisoes.filter((d) => d.mao === m).map((d) => nomeDaAcao(umSpot!, d.acao))
    return `Range: ${textoDasFrequencias(umSpot!, umSpot!.simples[m]!)}. ${minhas.length ? `Você: ${minhas.join(', ')}` : 'Não caiu'}`
  }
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
            <p class="manchete">{conclusao(sessao.decisoes)}</p>
            <p class="complemento">{complemento(r, desafio, umSpot !== null)}</p>
            {botoes('so-largo')}
          </div>
          {mostraMapa && <MapaDeErros spot={umSpot} mapa={r.mapa!} descrever={descrever} />}
          {mostraLista && <MaosParaRever maos={rever} comSpot={!umSpot} />}
          {desafio && r.hoje && (
            <section class="secao">
              <h2>Sua mira hoje</h2>
              {r.hoje.veredito === null ? (
                <p class="sub">{leituraDaMira(r.hoje)}</p>
              ) : (
                <>
                  <p class="sub">
                    O centro é o range.{r.antes && ' O ponto vazado é a sua média de antes.'}
                    {r.hoje.faltaVertical && soOsNumeros(r.hoje.tendencia)}
                  </p>
                  <Mira dados={[...(r.antes ? [{ mira: r.antes, nome: '', antes: true }] : []), { mira: r.hoje, nome: 'hoje' }]} />
                </>
              )}
            </section>
          )}
        </div>
      </div>
      {botoes('so-celular')}
    </main>
  )
}

/** Um desafio tem poucas mãos de raise e de call para dizer se você está passive ou aggressive. */
const soOsNumeros = ({ passive, aggressive }: Tendencia) =>
  passive && aggressive && ` Passive: ${passive.erros} de ${passive.maos}. Aggressive: ${aggressive.erros} de ${aggressive.maos}.`

function complemento(r: ResultadoDaSessao, desafio: boolean, umSpot: boolean): ComponentChildren {
  const { diferenca: d } = r
  const media = `da sua média ${umSpot ? 'neste spot' : 'nestes spots'}`
  const frases = [
    d ? `${plural(Math.abs(d), 'ponto', 'pontos')} ${d > 0 ? 'acima' : 'abaixo'} ${media}` : null,
    r.placar.errosGrosseiros > 0 && plural(r.placar.errosGrosseiros, 'erro grosseiro', 'erros grosseiros'),
    r.lentos > 0 && plural(r.lentos, 'acerto lento', 'acertos lentos'),
    desafio ? !r.completo && 'Parou antes das 30 mãos: fica fora do acerto por desafio' : 'Estudo não conta na evolução',
  ].filter(Boolean)
  return frases.length > 0 && `${frases.join('. ')}.`
}

function MaosParaRever({ maos, comSpot }: { maos: MaoParaEstudar[]; comSpot: boolean }) {
  return (
    <section class="secao">
      <h2>Mãos para rever</h2>
      <ul class="rever">
        {maos.map((m) => {
          const spot = spotPorId.get(m.spot)!
          const voce =
            m.motivo === 'lento'
              ? `Acertou em ${segundos(m.ms)}`
              : `Você: ${m.acoesErradas.map((a) => nomeDaAcao(spot, a)).join(', ')}`
          return (
            <li key={`${m.spot}/${m.mao}`}>
              <p>
                <b>{m.mao}</b>
                <small>
                  {comSpot && `${spot.name}. `}
                  {voce}. Range: {textoDasFrequencias(spot, spot.simples[m.mao]!)}
                </small>
              </p>
              <LinhaDaMao spot={spot} mao={m.mao} />
            </li>
          )
        })}
      </ul>
    </section>
  )
}
