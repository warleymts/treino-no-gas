// Catálogo de exercícios. Um por linha:
// id | nome | equipamento | tipo | músculos que ajudam | outros nomes | dica 1 | dica 2
// equipamento: m máquina, p polia, b barra, h halteres, c corpo
// tipo: c carga, r repetições (peso do corpo), t tempo, a cardio
// Linha que começa com "-" não tem desenho: o app pede a foto da máquina.

export const GRUPOS = {
  peito: 'Peito', costas: 'Costas', ombros: 'Ombros', biceps: 'Bíceps', triceps: 'Tríceps',
  quadriceps: 'Quadríceps', posterior: 'Posterior de coxa', gluteos: 'Glúteos e adutores',
  panturrilha: 'Panturrilha', abdomen: 'Abdômen', cardio: 'Cardio',
};
export const GRUPOS_CURTOS = {
  peito: 'peito', costas: 'costas', ombros: 'ombros', biceps: 'bíceps', triceps: 'tríceps',
  quadriceps: 'pernas', posterior: 'pernas', gluteos: 'glúteos', panturrilha: 'panturrilha',
  abdomen: 'abdômen', cardio: 'cardio',
};
export const EQUIPS = { m: 'Máquina', p: 'Polia', b: 'Barra', h: 'Halteres', c: 'Sem aparelho' };
export const TIPOS = { c: 'Carga e repetições', r: 'Só repetições', t: 'Tempo parado', a: 'Cardio' };

const TEXTO = `
# peito
supino-reto-barra|Supino reto com barra|b|c|triceps,ombros|bench press, supino livre|Pés firmes no chão e escápulas juntas no banco.|Desça a barra até a linha do peito, sem quicar.
supino-inclinado-barra|Supino inclinado com barra|b|c|ombros,triceps||Banco entre 30 e 45 graus.|A barra desce na parte alta do peito.
supino-declinado-barra|Supino declinado com barra|b|c|triceps||Prenda os pés antes de tirar a barra do suporte.|A barra desce na parte de baixo do peito.
supino-reto-halteres|Supino reto com halteres|h|c|triceps,ombros||Cotovelos um pouco abaixo da linha dos ombros.|Suba sem bater um halter no outro.
supino-inclinado-halteres|Supino inclinado com halteres|h|c|ombros,triceps||Banco entre 30 e 45 graus.|Apoie os halteres nas coxas para chegar na posição.
supino-declinado-halteres|Supino declinado com halteres|h|c|triceps||Prenda os pés e deite devagar, halteres junto do peito.|Desça até alongar o peito, sem forçar o ombro.
supino-maquina|Supino na máquina|m|c|triceps,ombros|chest press, supino sentado, supino articulado|Ajuste o banco: pegadas na altura do meio do peito.|Volte devagar, sem deixar os pesos baterem.
supino-inclinado-maquina|Supino inclinado na máquina|m|c|ombros,triceps|chest press inclinado, supino articulado|Costas inteiras no encosto.|Empurre sem travar os cotovelos.
supino-declinado-maquina|Supino declinado na máquina|m|c|triceps|chest press declinado|Empurre para baixo e à frente.|Ombros longe das orelhas o tempo todo.
supino-reto-smith|Supino reto no Smith|m|c|triceps,ombros|barra guiada, multiforça|Posicione o banco para a barra descer no meio do peito.|Confira as travas de segurança antes de começar.
supino-inclinado-smith|Supino inclinado no Smith|m|c|ombros,triceps|barra guiada, multiforça|A barra desce na parte alta do peito.|Gire os punhos para destravar e para travar.
crucifixo-reto|Crucifixo reto com halteres|h|c|ombros|fly|Cotovelos levemente dobrados do começo ao fim.|Abra até a linha dos ombros e volte como num abraço.
crucifixo-inclinado|Crucifixo inclinado com halteres|h|c|ombros|fly inclinado|Banco entre 30 e 45 graus.|O movimento é no ombro, o cotovelo fica parado.
crucifixo-polia-banco|Crucifixo na polia com banco|p|c|ombros|crucifixo no cabo|Polias embaixo e banco no meio das duas.|Junte as mãos em cima do peito e segure um segundo.
voador|Voador|m|c|ombros|peck deck, pec deck, fly máquina, borboleta|Cotovelos na altura dos ombros.|Junte os braços e segure um segundo antes de voltar.
crossover|Crossover|p|c|ombros|cross over, crucifixo em pé na polia|Um pé à frente e tronco levemente inclinado.|Junte as mãos na frente do quadril, sem jogar o corpo.
pullover-halter|Pullover com halter|h|c|costas|pull over|Segure um halter só, com as duas mãos.|Desça atrás da cabeça até onde o ombro deixar.
flexao|Flexão de braço|c|r|triceps,ombros|push up, apoio de frente|Corpo reto da cabeça ao calcanhar.|Se pesar, apoie os joelhos no chão.
flexao-pes-elevados|Flexão com os pés no banco|c|r|ombros,triceps|flexão declinada, flexão pés elevados|Pés no banco e mãos no chão, um pouco além dos ombros.|Não deixe o quadril cair.
paralelas|Paralelas|c|r|triceps,ombros|dips, mergulho nas paralelas|Incline o tronco à frente para usar mais o peito.|Desça até o cotovelo chegar perto de 90 graus.

# costas
puxada-frontal|Puxada frontal|p|c|biceps|pulley frente, puxada alta, puxador, lat pulldown|Trave as coxas embaixo do apoio.|Puxe a barra até a parte alta do peito, peito aberto.
puxada-supinada|Puxada supinada|p|c|biceps|pulley supinado, puxada invertida|Palmas viradas para você, mãos na largura dos ombros.|Leve os cotovelos para baixo, junto do corpo.
puxada-triangulo|Puxada com triângulo|p|c|biceps|pulley triângulo, puxada fechada|Puxe o triângulo até o peito.|Suba devagar até esticar os braços.
pulldown-bracos-retos|Pulldown com braços retos|p|c|triceps|pullover na polia|Braços quase esticados o tempo todo.|Leve a barra da altura dos olhos até as coxas.
remada-baixa|Remada baixa|p|c|biceps|remada sentada, remada no cabo|Joelhos levemente dobrados e costas retas.|Puxe até o umbigo, juntando as escápulas.
-remada-maquina|Remada na máquina|m|c|biceps|remada articulada, remada sentada máquina|Peito encostado no apoio.|Puxe levando os cotovelos para trás.
remada-cavalinho|Remada cavalinho|m|c|biceps|remada T, barra T|Tronco inclinado e coluna reta.|Puxe até o abdômen sem levantar o tronco.
remada-curvada|Remada curvada|b|c|biceps,posterior|bent over row|Joelhos dobrados, tronco inclinado e coluna reta.|Puxe a barra até o umbigo.
remada-curvada-supinada|Remada curvada supinada|b|c|biceps|remada curvada invertida, remada yates|Palmas viradas para a frente.|Cotovelos rentes ao corpo.
remada-serrote|Remada serrote|h|c|biceps|remada unilateral, remada com halter, serrote|Um joelho e uma mão apoiados no banco.|Puxe o halter em direção ao quadril.
remada-invertida|Remada invertida|c|r|biceps|remada com peso do corpo, remada australiana|Barra na altura da cintura e corpo reto.|Puxe o peito até a barra.
barra-fixa|Barra fixa|c|r|biceps|pull up, barra pronada|Mãos um pouco além da largura dos ombros.|Suba até o queixo passar da barra.
barra-fixa-supinada|Barra fixa supinada|c|r|biceps|chin up|Palmas viradas para você.|Desça até esticar os braços, sem balançar.
barra-fixa-neutra|Barra fixa com pegada neutra|c|r|biceps|barra fixa fechada, barra com triângulo|Palmas viradas uma para a outra.|Suba com o peito aberto.
-graviton|Graviton|m|c|biceps,triceps|barra fixa assistida, paralela assistida, gravitron|Quanto mais peso na placa, mais leve fica.|Suba e desça devagar, sem soltar o corpo.
levantamento-terra|Levantamento terra|b|c|posterior,gluteos|deadlift, terra|Barra perto da canela e coluna reta.|Empurre o chão e suba quadril e ombros juntos.
extensao-lombar|Extensão lombar|c|r|gluteos,posterior|banco romano, hiperextensão, lombar|Apoio logo abaixo da dobra do quadril.|Suba até alinhar o corpo, sem jogar para trás.
super-homem|Super-homem|c|r|gluteos|superman, lombar no solo|De barriga para baixo, tire braços e pernas do chão.|Segure dois segundos em cima.
encolhimento-barra|Encolhimento com barra|b|c||trapézio, shrug|Suba os ombros em direção às orelhas.|Só sobe e desce, sem girar os ombros.
encolhimento-halteres|Encolhimento com halteres|h|c||trapézio, shrug|Braços soltos ao lado do corpo.|Segure um segundo em cima.

# ombros
desenvolvimento-maquina|Desenvolvimento na máquina|m|c|triceps|shoulder press, desenvolvimento articulado|Ajuste o banco: pegadas na altura dos ombros.|Suba sem travar os cotovelos.
desenvolvimento-halteres|Desenvolvimento com halteres|h|c|triceps|shoulder press|Comece com os halteres na altura das orelhas.|Abdômen firme para não arquear as costas.
desenvolvimento-barra|Desenvolvimento com barra|b|c|triceps|desenvolvimento sentado, militar|A barra desce na frente do rosto, até o queixo.|Costas apoiadas no banco.
desenvolvimento-em-pe|Desenvolvimento em pé|b|c|triceps|desenvolvimento militar, military press|Contraia glúteos e abdômen antes de empurrar.|Passe a barra rente ao rosto.
desenvolvimento-arnold|Desenvolvimento Arnold|h|c|triceps|arnold press|Comece com as palmas viradas para você.|Gire os punhos enquanto sobe.
elevacao-lateral|Elevação lateral|h|c||abdução de ombros|Suba até a altura dos ombros, cotovelo macio.|Carga leve e sem balançar o corpo.
-elevacao-lateral-polia|Elevação lateral na polia|p|c||elevação lateral no cabo|Polia baixa, com o cabo na frente do corpo.|Suba até a altura do ombro.
-elevacao-lateral-maquina|Elevação lateral na máquina|m|c|||Braços encostados nas almofadas, cotovelos dobrados.|Suba até a altura dos ombros.
elevacao-frontal|Elevação frontal alternada|h|c|peito|elevação frontal com halteres|Um braço de cada vez, até a altura dos olhos.|Desça devagar, sem embalar.
elevacao-frontal-polia|Elevação frontal na polia|p|c|peito|elevação frontal no cabo|De costas para a polia baixa, um braço por vez.|Suba até a altura do ombro.
crucifixo-inverso|Crucifixo inverso|h|c|costas|voador inverso com halteres, fly inverso|Testa apoiada no banco e tronco inclinado.|Abra os braços com os cotovelos levemente dobrados.
-crucifixo-inverso-maquina|Voador inverso|m|c|costas|peck deck inverso, crucifixo inverso na máquina|Sente de frente para o encosto.|Abra os braços até a linha dos ombros.
crucifixo-inverso-polia|Crucifixo inverso na polia|p|c|costas|crucifixo inverso no cabo|Tronco inclinado, o cabo cruza na frente do corpo.|Abra o braço até a altura do ombro.
face-pull|Face pull|p|c|costas|puxada para o rosto|Polia na altura do rosto ou um pouco acima.|Puxe a corda até o rosto, abrindo os cotovelos.
remada-alta-barra|Remada alta com barra|b|c|costas,biceps||Os cotovelos sobem antes das mãos.|Pare na altura do peito.
remada-alta-polia|Remada alta na polia|p|c|costas,biceps|remada alta no cabo|Fique perto da polia baixa.|Suba com os cotovelos, até a altura do peito.

# biceps
rosca-direta-barra|Rosca direta com barra|b|c||rosca bíceps|Cotovelos junto do corpo.|Suba sem jogar o tronco para trás.
rosca-direta-w|Rosca direta com barra W|b|c||barra EZ, rosca bíceps|Segure nas curvas da barra, onde o punho ficar melhor.|Desça até quase esticar os braços.
rosca-direta-halteres|Rosca direta com halteres|h|c||rosca simultânea|Os dois braços sobem juntos.|Cotovelos parados ao lado do corpo.
rosca-alternada|Rosca alternada|h|c||rosca bíceps com halteres|Um braço de cada vez.|Gire a palma para cima durante a subida.
rosca-martelo|Rosca martelo|h|c||hammer|Palmas viradas uma para a outra.|Punho firme, sem girar.
rosca-martelo-corda|Rosca martelo na corda|p|c||rosca na polia com corda|Polia baixa e cotovelos junto do corpo.|Abra um pouco a corda lá em cima.
rosca-direta-polia|Rosca direta na polia|p|c||rosca no cabo, rosca no pulley|Um passo atrás, para o cabo ficar esticado.|Cotovelos parados.
rosca-unilateral-polia|Rosca unilateral na polia|p|c||rosca no cabo|Um braço por vez, cotovelo parado.|Mesmo número de repetições dos dois lados.
rosca-polia-alta|Rosca na polia alta|p|c||bíceps no crossover, duplo bíceps|Braços abertos na altura dos ombros.|Traga as mãos até perto das orelhas.
rosca-scott-barra|Rosca Scott com barra|b|c||banco Scott|Axilas encostadas no topo do apoio.|Não estique o cotovelo com tranco.
rosca-scott-maquina|Rosca Scott na máquina|m|c||preacher curl|Ajuste o banco para o braço ficar todo apoiado.|Desça devagar.
rosca-scott-halter|Rosca Scott com halter|h|c||rosca Scott unilateral|Braço inteiro apoiado no banco, um lado por vez.|Não tire o cotovelo do apoio.
rosca-maquina|Rosca na máquina|m|c||bíceps máquina|Cotovelo alinhado com o eixo da máquina.|Volte devagar, sem bater os pesos.
rosca-concentrada|Rosca concentrada|h|c|||Cotovelo apoiado na parte de dentro da coxa.|Suba devagar e aperte em cima.
rosca-inclinada|Rosca no banco inclinado|h|c||rosca 45 graus|Costas no banco e braços soltos.|Só o antebraço se mexe.
rosca-inversa|Rosca inversa|h|c||rosca pronada, antebraço|Palmas viradas para baixo.|Use menos carga que na rosca direta.
rosca-spider|Rosca spider|b|c||rosca aranha|Peito apoiado no banco e braços soltos à frente.|Suba sem mexer os ombros.

# triceps
triceps-pulley|Tríceps pulley|p|c||tríceps na polia, tríceps barra reta, pushdown|Cotovelos junto do corpo.|Empurre até esticar os braços e volte devagar.
triceps-corda|Tríceps na corda|p|c||tríceps corda, tríceps na polia com corda|Abra a corda no final do movimento.|Cotovelos parados.
triceps-barra-v|Tríceps com barra V|p|c||tríceps pulley V|Punhos firmes, sem dobrar.|Só o antebraço se mexe.
triceps-pulley-inverso|Tríceps pulley inverso|p|c||tríceps supinado|Palmas viradas para cima.|Use menos carga que no pulley normal.
triceps-unilateral-polia|Tríceps unilateral na polia|p|c||tríceps no cabo|Um braço por vez, cotovelo junto do corpo.|Estique até o fim e volte devagar.
triceps-testa-barra|Tríceps testa com barra|b|c||skull crusher|Braços parados, só o cotovelo dobra.|Desça a barra com controle até perto da testa.
triceps-testa-halteres|Tríceps testa com halteres|h|c||skull crusher|Os halteres descem ao lado da cabeça.|Cotovelos apontados para o teto.
triceps-frances-halter|Tríceps francês com halter|h|c|||Um halter só, com as duas mãos, atrás da cabeça.|Cotovelos fechados e apontados para cima.
triceps-frances-barra|Tríceps francês com barra|b|c|||Costas retas e abdômen firme.|Desça atrás da cabeça e estique os braços.
triceps-frances-polia|Tríceps francês na polia|p|c||tríceps francês com corda|De costas para a polia, mãos atrás da cabeça.|Estique para cima sem arquear as costas.
triceps-frances-unilateral|Tríceps francês unilateral|h|c|||Um braço por vez, cotovelo apontado para cima.|Desça devagar atrás da cabeça.
triceps-coice|Tríceps coice|h|c||kickback|Tronco inclinado e braço junto do corpo.|Estique o cotovelo para trás e segure um segundo.
triceps-maquina|Tríceps na máquina|m|c||extensão de tríceps|Cotovelos alinhados com o eixo da máquina.|Braços apoiados o tempo todo.
triceps-mergulho-maquina|Mergulho na máquina|m|c|peito|paralela máquina, dip machine|Costas no encosto e ombros baixos.|Empurre para baixo até quase esticar os braços.
mergulho-banco|Mergulho no banco|c|r|peito,ombros|tríceps banco|Mãos na borda e quadril perto do banco.|Desça até o cotovelo chegar perto de 90 graus.
supino-fechado|Supino fechado|b|c|peito|supino pegada fechada|Mãos na largura dos ombros, não mais juntas que isso.|Cotovelos rentes ao corpo.
flexao-fechada|Flexão fechada|c|r|peito|flexão diamante|Mãos próximas, embaixo do peito.|Cotovelos rentes ao corpo.

# quadriceps
leg-press|Leg press 45°|m|c|gluteos,posterior|leg 45, leg inclinado|Lombar e quadril sempre no encosto.|Não trave os joelhos quando esticar.
-leg-press-horizontal|Leg press horizontal|m|c|gluteos|leg horizontal, leg sentado|Ajuste o banco para o joelho começar perto de 90 graus.|Não trave os joelhos no final.
cadeira-extensora|Cadeira extensora|m|c||extensora, extensão de joelhos|Joelho alinhado com o eixo da máquina.|Segure um segundo com a perna esticada.
hack|Hack|m|c|gluteos|hack squat, agachamento hack|Costas inteiras no encosto.|Joelhos na direção dos pés, descida controlada.
agachamento-livre|Agachamento livre|b|c|gluteos,posterior|squat, agachamento com barra|Barra apoiada no trapézio, não no pescoço.|Quadril para trás e joelhos na direção dos pés.
agachamento-smith|Agachamento no Smith|m|c|gluteos|barra guiada, multiforça|Pés um pouco à frente da barra.|Gire a barra para destravar e para travar.
agachamento-frontal|Agachamento frontal|b|c|gluteos|front squat|Barra na frente dos ombros, cotovelos altos.|Tronco o mais reto que der.
agachamento-halteres|Agachamento com halteres|h|c|gluteos||Halteres ao lado do corpo.|Calcanhares no chão o tempo todo.
agachamento-goblet|Agachamento goblet|h|c|gluteos|agachamento taça, kettlebell|Segure o peso junto do peito.|Desça com o tronco reto e os joelhos abertos.
agachamento-sumo|Agachamento sumô|h|c|gluteos||Pés afastados, pontas viradas para fora.|O halter desce reto entre as pernas.
-agachamento-bulgaro|Agachamento búlgaro|h|c|gluteos|búlgaro|Peito do pé de trás apoiado no banco.|Desça reto, com o peso na perna da frente.
agachamento-banco|Agachamento no banco|b|c|gluteos|box squat|Desça até encostar no banco, sem sentar de vez.|Suba empurrando o chão com o pé inteiro.
afundo-halteres|Afundo com halteres|h|c|gluteos|lunge|Passo largo e tronco reto.|O joelho de trás desce até perto do chão.
afundo-barra|Afundo com barra|b|c|gluteos|lunge|Barra apoiada no trapézio.|Faça todas de um lado e depois troque.
passada|Passada|h|c|gluteos|avanço, passada caminhando|Caminhe alternando as pernas.|Conte as repetições por perna.
subida-banco|Subida no banco|h|c|gluteos|step up|Pé inteiro em cima do banco.|Suba com a perna de cima, sem impulso da outra.

# posterior
mesa-flexora|Mesa flexora|m|c|panturrilha|flexora deitada|Joelhos logo depois da borda do banco.|Quadril encostado no banco durante a subida.
cadeira-flexora|Cadeira flexora|m|c|panturrilha|flexora sentada|Joelho alinhado com o eixo da máquina.|Apoio firme em cima das coxas.
flexora-em-pe|Flexora em pé|m|c||flexora unilateral|Uma perna de cada vez.|Suba o calcanhar sem mexer o quadril.
stiff-barra|Stiff com barra|b|c|gluteos,costas|terra romeno, RDL|Quadril para trás e coluna reta.|A barra desce rente às pernas.
stiff-halteres|Stiff com halteres|h|c|gluteos,costas|terra romeno, RDL|Joelhos levemente dobrados e parados.|Desça até sentir alongar atrás da coxa.

# gluteos
cadeira-abdutora|Cadeira abdutora|m|c||abdutora, abdução|Costas no encosto.|Abra e volte devagar, sem bater os pesos.
cadeira-adutora|Cadeira adutora|m|c||adutora, adução, parte interna da coxa|Comece com uma abertura confortável.|Feche e segure um segundo.
elevacao-pelvica|Elevação pélvica no solo|c|r|posterior|ponte, ponte de glúteo|Pés no chão, na largura do quadril.|Suba e aperte o glúteo por dois segundos.
-elevacao-pelvica-maquina|Elevação pélvica na máquina|m|c|posterior|hip thrust|Apoio na dobra do quadril.|Suba até alinhar joelho, quadril e ombro.
-elevacao-pelvica-barra|Elevação pélvica com barra|b|c|posterior|hip thrust|Costas na borda do banco e barra com proteção.|Suba até alinhar joelho, quadril e ombro.
-gluteo-maquina|Glúteo na máquina|m|c|posterior|coice na máquina|Tronco apoiado e quadril parado.|Empurre com o calcanhar.
coice-polia|Coice na polia|p|c|posterior|glúteo no cabo, kickback|Caneleira no tornozelo e mãos apoiadas.|Leve a perna para trás sem arquear a lombar.
gluteo-quatro-apoios|Glúteo quatro apoios|c|r||coice no solo|Mãos embaixo dos ombros, joelho embaixo do quadril.|Suba a perna sem girar o quadril.
aducao-polia|Adução na polia|p|c||adução no cabo|Caneleira na perna que fica perto da polia.|Cruze a perna na frente do corpo, devagar.
abducao-em-pe|Abdução em pé|c|r||abdução de quadril|Segure em um apoio para se equilibrar.|Abra a perna para o lado sem inclinar o tronco.

# panturrilha
panturrilha-em-pe-maquina|Panturrilha em pé na máquina|m|c||gêmeos em pé|Ponta dos pés no degrau, calcanhar para fora.|Desça bem e segure um segundo em cima.
panturrilha-sentado|Panturrilha sentado|m|c||banco panturrilha, gêmeos sentado, sóleo|Apoio em cima da coxa, perto do joelho.|Movimento completo: desça tudo e suba tudo.
panturrilha-leg-press|Panturrilha no leg press|m|c||gêmeos no leg|Só a ponta dos pés na plataforma.|Joelhos quase esticados, sem travar.
panturrilha-barra|Panturrilha em pé com barra|b|c||gêmeos em pé|Barra apoiada no trapézio.|Suba na ponta dos pés e desça devagar.

# abdomen
abdominal-supra|Abdominal supra|c|r||crunch, abdominal curto|Suba soltando o ar.|Queixo longe do peito, sem forçar o pescoço.
abdominal-pes-no-banco|Abdominal com pés no banco|c|r||crunch com pernas elevadas|Pernas apoiadas no banco, joelhos em 90 graus.|Suba só a parte de cima das costas.
abdominal-declinado|Abdominal no banco declinado|c|r|||Prenda os pés no apoio.|Desça devagar, sem despencar.
abdominal-infra|Abdominal infra|c|r||infra no solo|Tire o quadril do chão, levando os pés para cima.|Desça devagar, sem embalar.
abdominal-bicicleta|Abdominal bicicleta|c|r|||Cotovelo em direção ao joelho contrário.|Movimento lento, sem puxar a cabeça.
abdominal-cruzado|Abdominal cruzado|c|r||oblíquo|Leve o ombro em direção ao joelho contrário.|Mesmo número de repetições dos dois lados.
abdominal-polia|Abdominal na polia|p|c||abdominal na corda, abdominal ajoelhado|De joelhos, com a corda ao lado da cabeça.|Enrole o tronco; o quadril fica parado.
-abdominal-maquina|Abdominal na máquina|m|c|||Ajuste o apoio na altura do peito.|Enrole o tronco soltando o ar.
abdominal-canivete|Abdominal canivete|c|r||abdominal em V|Suba tronco e pernas ao mesmo tempo.|Se pesar, dobre os joelhos.
abdominal-russo|Abdominal russo|c|r||russian twist, oblíquo|Tronco inclinado para trás e coluna reta.|Gire de um lado para o outro, sem pressa.
elevacao-pernas-barra|Elevação de pernas na barra|c|r||infra na barra|Suba as pernas sem balançar o corpo.|Com os joelhos dobrados fica mais leve.
elevacao-pernas-solo|Elevação de pernas no solo|c|r||infra no solo|Lombar encostada no chão.|Desça as pernas só até a lombar querer descolar.
roda-abdominal|Roda abdominal|c|r|costas|ab wheel, rolinho|Comece de joelhos e vá só até onde controla.|Abdômen firme para a lombar não afundar.
prancha|Prancha|c|t||isometria, plank|Cotovelos embaixo dos ombros.|Corpo reto, sem deixar o quadril cair.
prancha-lateral|Prancha lateral|c|t||isometria lateral, side plank|Cotovelo embaixo do ombro, quadril alto.|Mesmo tempo dos dois lados.
flexao-lateral|Flexão lateral com halter|h|c||oblíquo, inclinação lateral|Halter em uma mão só.|Incline para o lado e volte, sem girar.
rotacao-polia|Rotação na polia|p|c||lenhador, woodchop, oblíquo|Polia alta e braços quase esticados.|Gire o tronco levando as mãos até o quadril contrário.

# cardio
esteira|Esteira|m|a||corrida na esteira, caminhada na esteira|Prenda a chave de segurança na roupa.|Comece devagar por uns 5 minutos.
bicicleta|Bicicleta ergométrica|m|a||bike vertical, bike|Banco na altura do quadril.|Joelho quase esticado no ponto mais baixo.
bicicleta-horizontal|Bicicleta horizontal|m|a||bike reclinada, bike horizontal|Ajuste o banco para não travar o joelho.|Costas apoiadas no encosto.
eliptico|Elíptico|m|a||transport, elíptica|Pés inteiros na plataforma.|Tronco reto e mãos leves nas alças.
escada|Escada|m|a|gluteos|simulador de escada, escada infinita, stepper|Pise com o pé inteiro.|Não jogue o peso nos braços.
remo|Remo ergométrico|m|a|costas|remo seco, remador|Empurre com as pernas, depois puxe com os braços.|Na volta, estique os braços antes de dobrar os joelhos.
spinning|Spinning|m|a||bike indoor, RPM|Ajuste banco e guidão antes da aula.|Deixe sempre alguma carga no pedal.
corrida|Corrida na rua|c|a|||Comece com uns 5 minutos leves.|Passos curtos e ombros soltos.
caminhada|Caminhada|c|a|||Ritmo em que ainda dá para conversar.|Leve água.
pular-corda|Pular corda|c|a|panturrilha||Saltos baixos, na ponta dos pés.|Gire a corda com os punhos, não com os braços.
natacao|Natação|c|a|costas,ombros||Comece com umas voltas leves.|Solte o ar dentro da água.
luta|Luta|c|a||boxe, muay thai, jiu-jitsu, judô|Aqueça ombros, quadril e punhos.|Anote na observação o que treinou.
pedal-rua|Pedal na rua|c|a|quadriceps|bike, ciclismo|Capacete e luz sempre.|Marcha leve na subida.
yoga|Yoga|c|a||ioga|Respire sem prender o ar.|Respeite o limite do alongamento.
pilates|Pilates|c|a|abdomen||Abdômen ativo o tempo todo.|Movimento lento, junto com a respiração.
aula-coletiva|Aula coletiva|c|a||step, jump, funcional, dança|Chegue antes para pegar um bom lugar.|Avise quem dá a aula se tiver alguma dor.
`;

const UM_QUADRO = new Set(['prancha', 'prancha-lateral', 'esteira', 'bicicleta', 'bicicleta-horizontal', 'eliptico', 'escada', 'remo', 'spinning', 'corrida', 'caminhada', 'pular-corda', 'natacao', 'luta', 'pedal-rua', 'yoga', 'pilates', 'aula-coletiva']);

export const EXERCICIOS = [];
let grupo = '';
for (const l of TEXTO.trim().split('\n')) {
  if (l.startsWith('# ')) { grupo = l.slice(2).trim(); continue; }
  if (!l.trim()) continue;
  const [bruto, nome, equip, tipo, ajuda, outros, d1, d2] = l.split('|');
  const semDesenho = bruto.startsWith('-');
  const id = semDesenho ? bruto.slice(1) : bruto;
  EXERCICIOS.push({
    id, nome, grupo, equip, tipo, semDesenho,
    quadros: semDesenho ? 0 : UM_QUADRO.has(id) ? 1 : 2,
    ajuda: ajuda ? ajuda.split(',') : [],
    outros: outros ? outros.split(',').map(s => s.trim()) : [],
    dicas: [d1, d2].filter(Boolean),
  });
}
export const POR_ID = new Map(EXERCICIOS.map(e => [e.id, e]));
