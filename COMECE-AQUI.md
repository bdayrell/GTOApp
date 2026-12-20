# Comece aqui

Kit para iniciar o projeto no Claude Code. Nada aqui é código: são as instruções e os dados que o Claude Code vai seguir.

| Arquivo | Para quê |
| --- | --- |
| `CLAUDE.md` | Lido pelo Claude Code em toda sessão: stack, estrutura, regras de trabalho, glossário. |
| `docs/decisoes.md` | Todas as decisões, cada uma uma vez. Fonte de verdade das regras. |
| `docs/fases.md` | Fases, o pedido de cada sessão e o critério de pronto. |
| `docs/formato-de-ranges.md` | Como escrever e importar spots (para você e para uma IA). |
| `docs/planos/` | Cópias dos planos v1 (histórico com as suas anotações) e v2. Só para consulta: a fonte de verdade é `docs/decisoes.md`. |
| `data/config.yaml` | Limiares ajustáveis. |
| `data/spots/*.yaml` | 3 spots de **exemplo**, só para validar o app. |

Passos, uma vez:

1. Instale o Node.js LTS (nodejs.org) e o Claude Code.
2. Crie um repositório público vazio no GitHub e clone no seu computador.
3. Copie o conteúdo deste kit para a raiz do repositório e faça o primeiro commit.
4. No GitHub: Settings → Pages → Source: **GitHub Actions**.
5. Abra o Claude Code na pasta e comece pela sessão 0.1 de `docs/fases.md`.

Quando mudar uma decisão, mude em `docs/decisoes.md` primeiro e depois peça a mudança ao Claude Code apontando a seção.
