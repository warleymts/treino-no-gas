# No Gás — Sistema Visual (DESIGN.md)

## Mundo Visual e Metáfora
**Parede de azulejos brancos com rejunte sutil, ilustrações técnicas em azul cobalto e tubulação/registro de gás amarelo.**

O mundo empresta exatamente quatro coisas ao modo Operate:
1. **Tipografia:** `Gabarito` (400–900, self-hosted em `fontes/gabarito.woff2`), números tabulares (`font-feature-settings: 'tnum'`) em cronômetros, cargas, IMC, pesos e tabelas.
2. **Paleta comprometida:**
   - Claro: parede `#ffffff`, rejunte `#dbe2ec`, aguada `#dfe6f7`, tinta `#10204a`, texto secundário `#51608a`, traço/ação cobalto `#1b45b8`, gás `#ffc61a` (`#10204a` sobre gás), chama `#2f6bff`, agulha/alerta `#cf2f1c`, sucesso/saudável `#157347` (alto contraste sobre claro e escuro).
   - Escuro (`prefers-color-scheme: dark` e `data-tema="escuro"` — sempre sincronizados via tokens CSS): parede `#101c4f`, rejunte `#060d2e`, aguada `#22326f`, tinta `#e9efff`, secundário `#a5b4e0`, traço `#d5e0ff`, pintado `#3e69e6`, gás `#ffc61a`, agulha `#ff6f5b` (com texto `#2a0600` sobre fundo cheio para >= 6.8:1), sucesso `#4ade80` / `#082f1b`.
   - **Contraste obrigatório (WCAG AA + 1.4.11):** texto >= 4,5:1; bordas de controles (`--borda`) >= 3:1 nos dois temas (`#7f91ba` no claro, `#6377bf` no escuro).
3. **Densidade e geometria:** cartões são **placas** (`border-radius: 3px`) separadas por **rejunte** (`gap: 3px`) dentro de uma coluna mobile-first (`max-width: 540px`). Sem sombras borradas genéricas, sem glassmorphism, sem gradientes decorativos em texto, sem faixas laterais em cards.
4. **Movimento assinatura (signature move):** o cano de gás na calha esquerda, o registro que gira 90°, as bocas de fogão acendendo, os ladrilhos geométricos do mural e os **manômetros** (semanal e de IMC) com ponteiro mecânico — mais a tela de ignição **Wakening** na abertura.

## Regras de Craft Floor
- **Alvos de toque:** mínimo `44×44px` em todo elemento interativo (incluindo `.marca`, segmentos de progresso e ações secundárias).
- **Acessibilidade:** nenhum elemento interativo dentro de `role="img"`; estados de foco visíveis (`:focus-visible`); `aria-live` em avisos e leituras de gráficos; tabela equivalente em todos os gráficos; respeito integral a `prefers-reduced-motion: reduce`.
- **Desktop e mobile:** estados `:hover` apenas sob `@media (hover: hover)` para não prender estado no toque do celular.
- **Anti-padrões proibidos:** nunca usar emojis como ícones de UI (usar ícones SVG de traço 2px em `js/pecas.js`), nunca substituir controles nativos por fantasia visual, nunca bloquear a abertura com login obrigatório.
