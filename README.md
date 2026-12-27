# No Gás

Check-in e ficha de treino no celular. O check-in abre o gás e libera a ficha do dia; cada exercício mostra o boneco fazendo o movimento ao lado da foto da máquina da sua academia; cada treino pinta um azulejo no mural do ano.

## Instalar no iPhone

1. Abra `https://warleymts.github.io/treino-no-gas/` no **Safari**.
2. Toque em **Compartilhar**. Se não achar, toque antes em **•••**.
3. Escolha **Adicionar à Tela de Início**, deixe **Abrir como app web** ligado e toque em **Adicionar**.
4. Abra o **No Gás** pelo ícone, com internet na primeira vez, e deixe aberto até **Ajustes** mostrar “Pronto” em **Sem internet**.

Instale **antes** de montar a ficha: no iPhone, o app instalado guarda os dados separado do Safari.

## Como usar

- **Ficha:** monte cada dia da semana com os exercícios que quiser, ou comece por um modelo e troque o que precisar. Dá para mudar séries, repetições, carga, descanso e a ordem.
- **Hoje:** faça o check-in para liberar a ficha. Em cada série, confira a carga e as repetições e toque em “série feita”; o descanso começa sozinho. Máquina ocupada? Toque em **•••** e troque só naquele dia.
- **Máquinas:** 158 exercícios com busca por nome, apelido ou músculo. Tire a foto da máquina, anote a regulagem e crie os que faltarem.
- **Painel:** o mural do mês, semanas na meta, evolução de carga e séries por músculo.

## Seus dados

Ficha, treinos e fotos ficam **só no seu aparelho**. Nada é enviado para a internet nem para este repositório, e as fotos perdem a localização gravada pela câmera. Em troca, se o app for apagado, os dados vão junto: use **Ajustes → Guardar cópia** de vez em quando e salve o arquivo no app Arquivos ou no iCloud.

O bipe do descanso não toca com o iPhone no modo silencioso, e sites não podem fazer o iPhone vibrar.

## Publicar

É um site estático, sem etapa de build. No GitHub: **Settings → Pages → Deploy from a branch → `main` / `(root)` → Save**. O endereço fica pronto em alguns minutos. A cada mudança publicada, o app se atualiza sozinho e avisa.

## Mexer no código

```sh
npm run dev   # abre em http://localhost:8080 (usa o Python 3)
npm test      # confere as regras e os arquivos (Node 22 ou mais novo)
```

| Onde | O que tem |
| --- | --- |
| `js/dados/` | catálogo de exercícios e modelos de ficha |
| `js/logica.js` | regras: datas, sugestão de carga, recordes, meta |
| `js/estado.js`, `js/db.js` | estado do app e gravação no aparelho (IndexedDB) |
| `js/telas/` | uma tela por arquivo |
| `sw.js`, `arquivos.json` | funcionamento sem internet; arquivo novo precisa entrar na lista `arquivos.json`, e desenho alterado precisa mudar de nome |

## Créditos

Os bonecos vêm do Everkinetic (CC BY-SA 4.0). Detalhes e licenças em [CREDITOS.md](CREDITOS.md).
