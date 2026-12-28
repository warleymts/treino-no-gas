# No Gás — Contexto de Produto

## O que é
**No Gás** é um app web instalável (PWA) mobile-first para registro de treino de academia e acompanhamento de peso corporal/IMC. O check-in abre o registro de gás e libera a ficha do dia; cada exercício exibe o boneco animado (Everkinetic) ao lado da foto da máquina real da academia do usuário; cada treino concluído pinta um ladrilho no mural do ano.

## Quem usa
- Pessoas que treinam musculação ou cardio em academia usando o celular com uma mão só, muitas vezes suadas, com pressa entre séries e sob sinal fraco ou sem internet.
- Usuários recorrentes que acompanham evolução de carga, frequência semanal, recordes pessoais e acompanhamento de peso/IMC (saudável vs. acima do peso) em múltiplos aparelhos (iPhone, Android, desktop).

## Princípios de Produto
1. **Abertura imediata, sem parede de login:** o app abre pronto para uso (offline-first em IndexedDB) e oferece login com Google para saudação personalizada e sincronização em nuvem (Firestore) entre dispositivos.
2. **Uma ação principal por tela:** na academia, ninguém quer ler paredes de texto ou procurar botões escondidos. Ações primárias vivem na zona do polegar.
3. **Desfazer sempre que possível:** excluir série, sessão, pesagem, exercício ou trocar ficha permite desfazer com um toque.
4. **Honestidade nos dados de saúde:** o IMC classifica claramente abaixo do peso, faixa saudável, sobrepeso e obesidade pela OMS, informando a distância até a faixa saudável/meta e lembrando que musculação aumenta massa magra.
5. **Privacidade por padrão:** cada usuário só acessa seus próprios documentos no Firestore (`uid`); fotos locais removem metadados EXIF via canvas.

## Superfícies principais
- **Hoje (`#hoje`):** saudação personalizada (quando logado), resumo rápido de peso/IMC, registro de check-in, cano de gás descendo pela ficha do dia, resumo "Tá pago!" com cartão compartilhável.
- **Treino (`#treino-N`):** barra de progresso navegável, boneco + foto da máquina, regulagem, séries, cronômetro geral + descanso automático, calculadora de anilhas e sugestão de progressão.
- **Ficha (`#ficha`):** planejamento semanal (seg–dom), arrastar/teclado para reordenar, modelos prontos, cópia entre dias.
- **Máquinas (`#maquinas` / `#maquina-ID`):** catálogo de 158+ exercícios, busca sem acento/por apelido, foto própria, regulagem, histórico, 1RM estimado e gráfico de evolução.
- **Peso (`#peso`):** perfil corporal (altura e meta), indicador/manômetro de IMC, resposta direta sobre estar na faixa saudável ou acima do peso, registro rápido de pesagens, gráfico de evolução com meta e histórico editável.
- **Painel (`#painel`):** mural mensal de azulejos, resumo anual, manômetro semanal, recordes pessoais (carga, peso corporal, tempo e cardio), histórico filtrável, treinos por semana, evolução e séries por músculo.
- **Ajustes (`#ajustes`):** conta Google e status de nuvem, meta semanal, som/vibração/tela acesa, tema (automático/claro/escuro), cópia de segurança JSON, status offline.
