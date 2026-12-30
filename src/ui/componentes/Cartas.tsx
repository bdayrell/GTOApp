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

interface Props {
  cartas: readonly [Carta, Carta]
  spot: Spot
  /** Milissegundos até a próxima mão entrar sozinha; 0 = espera você. */
  saiEm: number
  /** A ação respondida, enquanto a mão está na mesa: fold leva as cartas embora; com call e raise elas ficam com você. */
  foi: IdAcao | null
  /** null = cartas paradas: já respondida, ou arrastar desligado em Ajustes. */
  aoResponder: ((acao: IdAcao) => void) | null
}

/** As suas duas cartas. Arrastar responde, e elas seguem para o lado da ação; soltar antes do limite cancela. */
export function Cartas({ cartas, spot, saiEm, foi, aoResponder }: Props) {
  const leva = useRef<HTMLDivElement>(null)
  const destino = useRef<HTMLDivElement>(null)
  const gesto = useRef<{ dedo: number; x: number; y: number; arrasto: Arrasto | null } | null>(null)
  const acoes = spot.actions.map((a) => a.id)
  // Quem respondeu arrastando parte de onde o dedo soltou, sem voltar ao meio: só aqui o CSS da ação assume.
  useLayoutEffect(() => {
    if (foi) leva.current!.style.transform = ''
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
    const peso = a.acao ? 1 : RESISTENCIA
    leva.current!.style.transform = `translate(${dx * peso}px, ${Math.min(DESCIDA_MAXIMA_PX, dy) * peso}px) rotate(${dx * peso * 0.06}deg)`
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
    else leva.current!.style.transform = ''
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
      <div ref={destino} class="destino" aria-hidden="true" />
    </>
  )
}
