# Criando seu Jogo no Estilo Space Shooter

Desafio de projeto do bootcamp **Órbi Web Games Developer (DIO)** com **duas implementações** independentes (acessíveis pelo launcher `index.html` na raiz):

## 1. [`versao-canvas/`](./versao-canvas/) — HTML5 Canvas + Áudio Procedural
- **100% offline** (sem assets externos).
- Nebulosa e campo estelar em parallax, caça estelar vetorial com propulsor e inclinação.
- **3 tipos de inimigos** (*scout*, *saucer* senoidal e *heavy* com 2 de HP).
- **Áudio procedural via Web Audio API** (laser, explosão, dano, avanço de onda e *game over*) com mudo (`M`).
- Escudo de 3 barras, ondas progressivas, pausa (`P`/`Esc`), *screen shake*, popups de pontuação, controles *touch* e recorde em `localStorage`.

## 2. [`versao-dom-assets/`](./versao-dom-assets/) — DOM + Assets Originais
- Implementação clássica com **manipulação do DOM** e posicionamento CSS.
- Utiliza os sprites originais da pasta `img/` de [SpruceGabriela/space-shooter-dio](https://github.com/SpruceGabriela/space-shooter-dio) (`hero.png`, `monster-1.png`, `monster-2.png`, `monster-3.png`, `shoot.png`, `explosion.png`, `space.png`).
- Inclui placar, vidas, recorde em `localStorage` e tela de *game over* com reinício.

## Controles

| Tecla | Ação |
|---|---|
| `W` / `S` ou `↑` / `↓` | Mover nave |
| `Espaço` (ou `F` no Canvas) | Disparar laser |
| `P` ou `Esc` (Canvas) | Pausar / retomar |
| `M` (Canvas) | Ligar / desligar som |

## Referência do desafio

- [SpruceGabriela/space-shooter-dio](https://github.com/SpruceGabriela/space-shooter-dio)

## Como jogar

Abra `index.html` na raiz para escolher a versão, ou abra diretamente `versao-canvas/index.html` / `versao-dom-assets/index.html`.
