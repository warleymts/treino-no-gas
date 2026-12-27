// Modelos de ficha. Servem de ponto de partida: tudo pode ser trocado depois.
// dias: índice 0 = segunda ... 6 = domingo. Item: id ou [id, {ajustes}]
const cardio = min => ({ min });
export const MODELOS = [
  {
    id: 'maquinas', nome: 'Só máquinas', dias: 3, resumo: 'Segunda, quarta e sexta. Corpo todo, fácil de aprender.',
    plano: {
      0: ['Corpo todo A', ['supino-maquina', 'puxada-frontal', 'leg-press', 'cadeira-flexora', 'desenvolvimento-maquina', 'abdominal-supra']],
      2: ['Corpo todo B', ['remada-baixa', 'voador', 'cadeira-extensora', 'mesa-flexora', 'rosca-maquina', 'triceps-pulley', 'prancha']],
      4: ['Corpo todo C', ['leg-press', 'supino-inclinado-maquina', 'puxada-triangulo', 'cadeira-abdutora', 'panturrilha-sentado', ['esteira', cardio(15)]]],
    },
  },
  {
    id: 'dois', nome: 'Duas vezes por semana', dias: 2, resumo: 'Segunda e quinta. Corpo todo nos dois dias.',
    plano: {
      0: ['Corpo todo A', ['agachamento-smith', 'supino-reto-halteres', 'puxada-frontal', 'cadeira-flexora', 'elevacao-lateral', 'triceps-corda', 'prancha']],
      3: ['Corpo todo B', ['leg-press', 'remada-baixa', 'supino-inclinado-halteres', 'stiff-halteres', 'rosca-direta-halteres', 'panturrilha-em-pe-maquina', 'abdominal-supra']],
    },
  },
  {
    id: 'abc', nome: 'ABC', dias: 3, resumo: 'Segunda, quarta e sexta. Cada dia um grupo.',
    plano: {
      0: ['Peito, ombro e tríceps', ['supino-reto-barra', 'supino-inclinado-halteres', 'voador', 'desenvolvimento-halteres', 'elevacao-lateral', 'triceps-pulley', 'triceps-corda']],
      2: ['Costas e bíceps', ['puxada-frontal', 'remada-baixa', 'remada-serrote', 'pulldown-bracos-retos', 'face-pull', 'rosca-direta-w', 'rosca-martelo']],
      4: ['Pernas e abdômen', ['agachamento-livre', 'leg-press', 'cadeira-extensora', 'mesa-flexora', 'cadeira-abdutora', 'panturrilha-em-pe-maquina', 'abdominal-infra', 'prancha']],
    },
  },
  {
    id: 'superior-inferior', nome: 'Superior e inferior', dias: 4, resumo: 'Segunda, terça, quinta e sexta.',
    plano: {
      0: ['Superior A', ['supino-reto-barra', 'remada-curvada', 'desenvolvimento-halteres', 'puxada-frontal', 'rosca-direta-barra', 'triceps-corda']],
      1: ['Inferior A', ['agachamento-livre', 'leg-press', 'cadeira-extensora', 'mesa-flexora', 'panturrilha-em-pe-maquina', 'abdominal-supra']],
      3: ['Superior B', ['supino-inclinado-halteres', 'remada-baixa', 'elevacao-lateral', 'puxada-triangulo', 'rosca-martelo', 'triceps-testa-barra']],
      4: ['Inferior B', ['stiff-barra', 'hack', 'cadeira-flexora', 'cadeira-abdutora', 'panturrilha-sentado', 'prancha']],
    },
  },
  {
    id: 'abcde', nome: 'Um grupo por dia', dias: 5, resumo: 'De segunda a sexta. Treinos mais curtos.',
    plano: {
      0: ['Peito', ['supino-reto-barra', 'supino-inclinado-halteres', 'voador', 'crossover', 'abdominal-supra']],
      1: ['Costas', ['puxada-frontal', 'remada-baixa', 'remada-serrote', 'pulldown-bracos-retos', 'extensao-lombar']],
      2: ['Pernas', ['agachamento-livre', 'leg-press', 'cadeira-extensora', 'mesa-flexora', 'panturrilha-em-pe-maquina']],
      3: ['Ombros', ['desenvolvimento-halteres', 'elevacao-lateral', 'crucifixo-inverso', 'encolhimento-halteres', 'prancha']],
      4: ['Braços', ['rosca-direta-w', 'triceps-pulley', 'rosca-martelo', 'triceps-testa-barra', 'rosca-scott-maquina', 'triceps-corda']],
    },
  },
];
