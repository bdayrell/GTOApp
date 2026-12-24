import '@fontsource-variable/archivo/wdth.css'
import { render } from 'preact'
import { App } from './ui/App.tsx'
import './ui/estilo.css'

render(<App />, document.getElementById('app')!)

// Pede ao navegador para não apagar o progresso quando faltar espaço.
void navigator.storage?.persist?.().catch(() => {})
