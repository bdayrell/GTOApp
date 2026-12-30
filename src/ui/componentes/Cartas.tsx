import { useLayoutEffect, useRef } from 'preact/hooks'
import { lerArrasto, type Arrasto } from '../../domain/gesto.ts'
import type { Carta, Naipe } from '../../domain/maos.ts'
import { rotuloDaAcao, type IdAcao, type Spot } from '../../domain/spot.ts'

// O \uFE0E pede o símbolo como texto; sem ele o Android desenha um emoji.
export const SIMBOLO: Record<Naipe, string> = { s: '♠\uFE0E', h: '♥\uFE0E', d: '♦\uFE0E', c: '♣\uFE0E' }
const NOME: Record<Naipe, string> = { s: 'espadas', h: 'copas', d: 'ouros', c: 'paus' }

/** Para baixo as cartas quase não andam: dali para baixo ficam os botões. */
const DESCIDA_MAXIMA_PX = 20
/** Numa direção sem ação as cartas resistem, para o dedo entender. */
const RESISTENCIA = 0.2
/** Antes disto ainda pode ser um toque. */
const FOLGA_DO_TOQUE_PX = 10
/** As fichas aparecem acima do dedo, que senão as cobriria. */
const ACIMA_DO_DEDO_PX = 34
/** O raise joga uma pilha; o call, uma ficha. */
const FICHAS = { call: [0], raise: [0, 1, 2, 3, 4] }

interface Props {
  cartas: readonly [Carta, Carta]
  spot: Spot
  /** Milissegundos até a próxima mão entrar sozinha; 0 = espera você. */
  saiEm: number
  /** A ação respondida, também na pausa: call e raise deixam as fichas na mesa. */
  acao: IdAcao | null
  /** A mesma ação, só enquanto a mão está sendo jogada: na pausa as cartas do fold voltam. */
  foi: IdAcao | null
  /** null = cartas paradas: já respondida, ou arrastar desligado em Ajustes. */
  aoResponder: ((acao: IdAcao) => void) | null
}

/** As suas duas cartas. Arrastar responde: no fold elas vão embora; no call e no raise, ficam, e saem delas as fichas. Soltar antes do limite cancela. */
export function Cartas({ cartas, spot, saiEm, acao, foi, aoResponder }: Props) {
  const leva = useRef<HTMLDivElement>(null)
  const fichas = useRef<HTMLDivElement>(null)
  const destino = useRef<HTMLDivElement>(null)
  const gesto = useRef<{ dedo: number; x: number; y: number; arrasto: Arrasto | null } | null>(null)
  const acoes = spot.actions.map((a) => a.id)
  // Quem respondeu arrastando parte de onde o dedo soltou, sem voltar ao meio: só aqui o CSS da ação assume.
  useLayoutEffect(() => {
    if (!foi) return
    leva.current!.style.transform = ''
    const f = fichas.current!
    f.classList.remove('na-mao')
    // Pelo botão ou pelo teclado, as fichas saem de cima das cartas.
    if (!f.style.getPropertyValue('--y0')) f.style.setProperty('--y0', `${leva.current!.getBoundingClientRect().top - f.getBoundingClientRect().top}px`)
  }, [foi])

  const comecou = (e: PointerEvent & { currentTarget: HTMLDivElement }) => {
    if (!aoResponder || gesto.current || e.button !== 0) return
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    e.currentTarget.classList.add('solta')
    gesto.current = { dedo: e.pointerId, x: e.clientX, y: e.clientY, arrasto: null }
  }
  // Desenha direto no elemento: acompanha o dedo sem redesenhar a tela.
  const moveu = (e: PointerEvent) => {
    const g = gesto.current
    if (g?.dedo !== e.pointerId) return
    const dx = e.clientX - g.x
    const dy = e.clientY - g.y
    const a = lerArrasto(dx, dy, acoes)
    g.arrasto = a
    // Só o fold leva as cartas; no call e no raise quem segue o dedo são as fichas.
    const peso = a.acao === 'fold' ? 1 : a.acao ? 0 : RESISTENCIA
    leva.current!.style.transform = `translate(${dx * peso}px, ${Math.min(DESCIDA_MAXIMA_PX, dy) * peso}px) rotate(${dx * peso * 0.06}deg)`
    const f = fichas.current!
    f.classList.toggle('na-mao', (a.acao === 'call' || a.acao === 'raise') && a.distancia > FOLGA_DO_TOQUE_PX)
    f.dataset.acao = a.acao ?? ''
    const mesa = f.getBoundingClientRect()
    f.style.setProperty('--x0', `${e.clientX - mesa.left}px`)
    f.style.setProperty('--y0', `${e.clientY - mesa.top - ACIMA_DO_DEDO_PX}px`)
    const alvo = destino.current!
    alvo.style.opacity = a.acao ? String(Math.min(1, Math.max(0, (a.distancia - 30) / 80))) : '0'
    alvo.classList.toggle('pronto', a.responde)
    if (!a.acao) return
    alvo.style.background = `var(--${a.acao})`
    alvo.textContent = rotuloDaAcao(spot, a.acao)
  }
  const soltou = (e: PointerEvent & { currentTarget: HTMLDivElement }) => {
    const g = gesto.current
    if (g?.dedo !== e.pointerId) return
    gesto.current = null
    e.currentTarget.classList.remove('solta')
    destino.current!.style.opacity = '0'
    if (e.type === 'pointerup' && g.arrasto?.responde && aoResponder) aoResponder(g.arrasto.acao!)
    else {
      leva.current!.style.transform = ''
      const f = fichas.current!
      f.classList.remove('na-mao')
      f.style.removeProperty('--x0')
      f.style.removeProperty('--y0')
    }
  }

  return (
    <>
      <div
        class={`cartas ${aoResponder ? 'arrastavel' : ''} ${foi ? `foi-${foi}` : ''} ${saiEm ? 'saindo' : ''}`}
        style={{ '--sai': `${saiEm}ms` }}
        onPointerDown={comecou}
        onPointerMove={moveu}
        onPointerUp={soltou}
        onPointerCancel={soltou}
      >
        <div ref={leva} class="leva">
          {cartas.map((c) => {
            const naipe = c[1] as Naipe
            return (
              <span key={c} class={`carta naipe-${naipe}`} role="img" aria-label={`${c[0]} de ${NOME[naipe]}`}>
                <span class="face">
                  <b>{c[0]}</b>
                  <i>{SIMBOLO[naipe]}</i>
                </span>
                <span class="verso" />
              </span>
            )
          })}
        </div>
      </div>
      <div ref={fichas} class={`jogadas ${saiEm ? 'saindo' : ''} ${acao === 'call' || acao === 'raise' ? `vai ${acao}` : ''}`} style={{ '--sai': `${saiEm}ms` }} aria-hidden="true">
        {FICHAS.raise.map((i) => (
          <span key={i} class={FICHAS.call.includes(i) ? '' : 'so-raise'} style={{ '--i': i }}>
            <Moeda />
          </span>
        ))}
      </div>
      <div ref={destino} class="destino" aria-hidden="true" />
    </>
  )
}

const LASCAS = Array.from({ length: 8 }, (_, i) => i * 45)
/** Uma ficha da sua pilha, na cor da ação. */
const Moeda = () => (
  <svg viewBox="0 0 100 112">
    <path d="M1 50A49 49 0 0 0 99 50V61A49 49 0 0 1 1 61Z" fill="color-mix(in oklab, var(--cor) 55%, #000)" />
    <circle cx="50" cy="50" r="49" fill="var(--cor)" />
    {LASCAS.map((g) => (
      <path key={g} d="M43 1.6A49 49 0 0 1 57 1.6L55 13.5A37 37 0 0 0 45 13.5Z" fill="#fdf0e2" transform={`rotate(${g} 50 50)`} />
    ))}
    <circle cx="50" cy="50" r="28" fill="#fdf0e2" />
    <circle cx="50" cy="50" r="19" fill="var(--cor)" />
  </svg>
)
