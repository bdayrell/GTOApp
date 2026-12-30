import '@fontsource-variable/archivo/wdth.css'
import { render } from 'preact'
import { abrirBanco } from './storage/banco.ts'
import { App } from './ui/App.tsx'
import './ui/estilo.css'

const banco = await abrirBanco(localStorage, Date.now())
render(<App banco={banco} />, document.getElementById('app')!)

// Pede ao navegador para não apagar o progresso quando faltar espaço.
void navigator.storage?.persist?.().catch(() => {})
