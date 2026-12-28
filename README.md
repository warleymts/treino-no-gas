# No Gás

Check-in, ficha de treino e acompanhamento de peso/IMC no celular. O check-in abre o registro de gás e libera a ficha do dia; cada exercício mostra o boneco animado ao lado da foto da máquina da sua academia; cada treino pinta um azulejo no mural do ano.

## Como usar

- **Hoje:** abertura com tela **Wakening**, saudação personalizada ao entrar com Google, check-in para liberar a ficha e cartão compartilhável **"Tá pago!"** no fim do treino.
- **Treino:** cronômetro geral do treino, séries com descanso automático, **1RM estimado**, **calculadora de anilhas por lado** e troca rápida de exercício caso a máquina esteja ocupada.
- **Ficha:** monte cada dia da semana ou comece por um modelo. Troque séries, repetições, carga, descanso e ordem (com **Desfazer**).
- **Máquinas:** 158 exercícios com busca sem acento ou por apelido, foto da sua academia, regulagem, melhor marca e 1RM estimado.
- **Peso:** acompanhe seu peso, informe sua altura e meta opcional, veja no **manômetro de IMC** (OMS) se está na faixa saudável ou acima do peso, quanto falta para a faixa ideal e o gráfico de evolução.
- **Painel:** mural do mês, semanas na meta, recordes pessoais (PRs), histórico filtrável com edição de treinos passados, evolução e séries por músculo.

## Conta Google e seus dados

Você pode usar o **No Gás** imediatamente sem conta (tudo salvo no aparelho via IndexedDB) ou entrar com sua **conta Google** (Firebase Auth + Firestore) para sincronizar ficha, treinos, regulagens, exercícios próprios e pesagens entre dispositivos. As fotos das máquinas continuam salvas localmente (sem metadados de localização) e entram na **Cópia de segurança** em JSON em **Ajustes**.

## Instalar no iPhone

1. Abra o endereço do app no **Safari**.
2. Toque em **Compartilhar** (ou **•••** → **Compartilhar**).
3. Escolha **Adicionar à Tela de Início**, deixe **Abrir como app web** ligado e toque em **Adicionar**.
4. Abra o **No Gás** pelo ícone com internet na primeira vez para guardar os desenhos offline.

## Rodar e testar

```sh
npm run dev   # sobe o servidor em http://localhost:8080 (Node 22+)
npm test      # roda os testes de regras e integridade dos arquivos
```

| Onde | O que tem |
| --- | --- |
| `server.mjs` | servidor estático leve para Cloud Run e ambiente local |
| `js/dados/` | catálogo de exercícios e modelos de ficha |
| `js/logica.js` | regras puras: datas, saudação, IMC/peso, 1RM, anilhas, recordes, backup |
| `js/nuvem.js` | Firebase Auth (Google Sign-In) e sincronização Firestore |
| `js/estado.js`, `js/db.js` | estado do app e gravação local (IndexedDB) |
| `js/telas/` | telas do app (incluindo `peso.js`) |
| `sw.js`, `arquivos.json` | modo offline e atualização automática |

## Créditos

Os bonecos vêm do Everkinetic (CC BY-SA 4.0). Detalhes e licenças em [CREDITOS.md](CREDITOS.md) e [js/vendor/LICENCAS.txt](js/vendor/LICENCAS.txt).
