# Plano do Projeto — LQZ Engenharia

> Fonte da verdade deste projeto. Quando mudar de ideia, mude aqui primeiro.
> Última atualização: 08/12/2026
>
> **Como este plano foi feito:** você pediu o plano inteiro proposto de uma vez, para corrigir depois.
> O que veio de você está marcado com **(você)**; o resto é **proposta da IA**, esperando a sua correção.
> `[APROVADO SEM REVISÃO: tudo o que não está marcado (você) — risco: foi decidido pela IA, não pela pessoa]`
>
> **Sobre o nome:** "Minha Obra" já é nome de um aplicativo à venda (minhaobra.app), por isso o
> provisório é outro. Troque quando quiser.

## Em uma frase

Um sistema de gestão de obras que acaba com o vaivém entre WhatsApp, e-mail, caderno e planilhas para
o engenheiro que toca várias obras ao mesmo tempo, juntando num lugar só, separado por obra, a
conciliação de pagamentos com notas fiscais, o diário com efetivo e fotos, os equipamentos, o
cronograma com o planejamento da semana, e a medição do mês.

---

# 1. Visão Estratégica

## Os problemas

### Problema 1 — Ligar pagamento com nota fiscal (todo dia)
- **Como acontece hoje (você):** todo dia você lança os comprovantes de pagamento no grupo do
  WhatsApp, abre o e-mail atrás das notas fiscais (às vezes a nota chega pelo próprio WhatsApp do
  fornecedor) e liga cada nota ao pagamento, na mão.
- **Frequência (você):** todo dia.
- **Custo:** `[PENDENTE: quantas horas por semana]`

### Problema 2 — Acompanhar o campo de 12 obras (todo dia)
- **Como acontece hoje (você):** efetivo e atividades acompanhados pelos grupos de WhatsApp; diário
  no caderno; fotos soltas no WhatsApp; controle de equipamentos em planilha.
- **Frequência (você):** todo dia.
- **Custo:** "muitas planilhas e ainda assim fico sem controle" (você). `[PENDENTE: horas por semana]`

### Problema 3 — Cronograma, planejamento semanal e medição mensal
- **Como acontece hoje (você):** cronograma e planejamento das atividades toda semana, e a medição
  fechada todo mês, tudo em planilha.
- **Frequência (você):** toda semana (planejamento) e todo mês (medição), por obra.
- **Custo:** `[PENDENTE: horas por fechamento de medição]`

**O que você quer parar de fazer na mão (você):** planilha de medição, diário no caderno, foto solta no
WhatsApp, conciliação bancária, cronograma, planejamento, controle de equipamentos.

## A solução

Um lugar só, separado por obra, onde:
1. **você** sobe o comprovante de cada pagamento e cada nota fiscal que chega, e liga um ao outro na
   Conciliação, que mostra na hora o que está sem par;
2. **o engenheiro de campo** lança pelo celular o diário do dia (efetivo, atividades, fotos), atualiza
   onde está cada equipamento e marca o avanço do cronograma e das atividades da semana;
3. **você** abre de manhã o **Painel do dia**: pendências da conciliação e, obra por obra, o efetivo de
   hoje, os equipamentos em uso e as atividades da semana atrasadas;
4. **você** fecha a medição do mês, já com as quantidades sugeridas pelo avanço que o campo marcou;
5. **o cliente** entra e vê o avanço da obra dele e as fotos, sem ver nenhum valor.

O sistema passa a ser **o lugar oficial**: o WhatsApp continua para conversa, mas comprovante, nota,
diário, foto e equipamento passam a morar aqui.

**O que ele NÃO faz (v1)** — proposta da IA:
- **Não lê o WhatsApp nem o e-mail sozinho.** Você sobe o arquivo (foto, PDF ou XML).
- **Não puxa o extrato do banco.** A conciliação da v1 é *pagamento ↔ nota fiscal*. Comparar com o
  extrato bancário fica para a v2 (ver "A conta que vai chegar depois").
- ~~Não controla estoque de materiais.~~ **Mudou em 07/12/2026 (você):** Materiais (pedidos e estoque)
  entrou na v1, como Fase 4. Ver "Materiais" abaixo.
- **Não faz cronograma com dependências e caminho crítico** (tipo MS Project). A v1 tem início e fim
  previstos e % realizado por serviço.
- **Não é app de loja (iPhone/Android).** Funciona no navegador do celular, com atalho na tela inicial.

## Funcionalidades (v1)

Construída em **quatro fases, nesta ordem**, porque cada uma já resolve uma dor sozinha:
**Fase 1 — Financeiro** (Conciliação, Pagamentos, Notas) · **Fase 2 — Campo** (Diário, Equipamentos,
Cronograma e Planejamento da semana, Painel do dia) · **Fase 3 — Medição** · **Fase 4 — Materiais**
(quadro de pedidos, depois estoque; acrescentada em 07/12/2026).

### Painel do dia (tela de início do gestor — você)
- **Abre em:** painel.
- **Mostra:** no topo, os contadores da conciliação ("Pagamentos sem nota", "Notas sem pagamento",
  com link para a Conciliação). Abaixo, um quadro com uma linha por obra em andamento: efetivo de hoje
  (próprio + terceiros), diário lançado hoje (sim/não), equipamentos na obra, atividades da semana
  (feitas / total) e atrasadas, % de avanço.
- **Ordem e filtro:** primeiro as obras com problema (sem diário hoje, atividade atrasada, equipamento
  locado vencendo); filtro por tipo de obra.
- **Ações:** clicar numa obra abre a obra; clicar num contador abre a Conciliação.
- **Vazio:** "Nenhuma obra em andamento. Cadastre a primeira obra para ver o painel."

### Conciliação (você)
- **Abre em:** três contadores e duas colunas.
- **Mostra:** "Pagamentos sem nota", "Notas sem pagamento", "Conciliado no mês (R$)"; à esquerda os
  pagamentos pendentes, à direita as notas pendentes.
- **Ordem e filtro:** mais antigos primeiro; filtro por obra e por fornecedor.
- **Ações:** + Pagamento, + Nota, Vincular, Dispensa nota (ex.: diária paga com recibo).
- **Ao clicar num pagamento:** as notas do mesmo fornecedor sobem como sugestão, a de valor mais
  próximo primeiro. Você confirma o vínculo.
- **Vazio:** "Tudo conciliado. Nenhum pagamento sem nota e nenhuma nota sem pagamento."
- **Nasce e morre:** o vínculo nasce quando você liga os dois; só você desfaz.

### Pagamentos e Notas fiscais
- **Abre em:** listas, com filtro por obra, mês, situação (e categoria, nos pagamentos).
- **Mostra:** data, obra, fornecedor, valor, situação (pagamento também: forma e categoria; nota:
  número e data de emissão).
- **Ações:** criar com o arquivo (comprovante: foto ou PDF; nota: PDF, XML ou foto), editar, apagar.
- **Vazio:** "Nenhum pagamento lançado." / "Nenhuma nota cadastrada."
- **Nasce e morre:** você cria; só você apaga. A mesma nota (fornecedor + número) não entra duas vezes.

### Obras
- **Abre em:** cartões.
- **Mostra:** nome, tipo (Apartamento, Praça, Escola, Campo, Quadra, Outro), contratante, situação,
  % de avanço.
- **Ações:** criar, editar, mudar situação, definir a equipe (engenheiro de campo, cliente).
- **Ao clicar:** abre a obra com abas Resumo · Diário · Cronograma · Equipamentos · Medição · Financeiro · Equipe.
- **Vazio:** "Nenhuma obra cadastrada. Comece criando a primeira obra."
- **Nasce e morre:** você cria; quando termina, vira "Concluída" (obra com lançamentos não se apaga).

### Diário de obra (tela de início do engenheiro de campo)
- **Abre em:** o diário de hoje da obra escolhida.
- **Mostra:** data, clima, efetivo próprio e de terceiros, atividades do dia, ocorrências, fotos.
- **Ações:** o engenheiro de campo cria e edita o próprio diário; você vê e corrige todos.
- **Vazio:** sempre abre o formulário de hoje.
- **Nasce e morre:** um diário por obra por dia. Só você apaga.

### Equipamentos
- **Abre em:** lista, agrupada por obra.
- **Mostra:** nome, código ou placa, próprio ou locado, obra onde está, situação (Em uso, Parado, Em
  manutenção, Devolvido), data de chegada na obra, data prevista de devolução (locados).
- **Ações:** cadastrar (você), mover de obra e mudar situação (você e o engenheiro de campo).
- **Vazio:** "Nenhum equipamento cadastrado."
- **Nasce e morre:** você cadastra; quando o locado é devolvido, vira "Devolvido" e sai das listas.
- O engenheiro de campo **não vê o valor da locação**: o valor fica no pagamento, que ele não vê.

### Cronograma e Planejamento da semana
- **Cronograma:** os serviços da obra com início e fim previstos e o **% realizado**, que o engenheiro
  de campo atualiza. Barra de cada serviço em vermelho quando o realizado está atrás do previsto para hoje.
- **Planejamento da semana:** as atividades previstas para a semana em cada obra (descrição, serviço do
  cronograma a que se ligam, responsável, situação: Planejada, Em andamento, Concluída, Não feita).
  Você e o engenheiro de campo planejam; ele marca o que foi feito.
- **Vazio:** "Nenhuma atividade planejada para esta semana."
- **Mudou em 07/12/2026 (você):** a tela vira **Planejamento**, no método Last Planner, com quatro abas
  que leem a mesma lista: **EAP** (árvore com código automático; pronta) → **Longo prazo** (cronograma
  em barras, previsto x real) → **Médio prazo** (Lookahead de 3 a 6 semanas com restrições por tipo)
  → **Curto prazo** (Kanban da semana, PPC e causa raiz do não realizado). Datas em dias úteis. Gestor e
  engenheiro de campo; o cliente não vê. Detalhes em PRD-FRONTEND, tela Planejamento.

### Medição mensal (você)
- **Abre em:** lista das medições da obra por mês.
- **Mostra:** por serviço: descrição, unidade, quantidade contratada, preço unitário, acumulado
  anterior, quantidade do mês, acumulado, %, valor do mês. Rodapé: total do mês, acumulado, % geral.
- **Ações:** nova medição (quantidades **já sugeridas** pelo % realizado do cronograma, e você ajusta),
  mudar para "Enviada" e "Aprovada", imprimir.
- **Vazio:** "Esta obra ainda não tem serviços cadastrados."
- **Nasce e morre:** você cria; depois de "Aprovada", fica travada.

### Materiais (você) — Fase 4, acrescentada em 07/12/2026
Não é inventário item a item: cada cartão é **um pedido** de material (ex.: "50 sacos de cimento").
- **Abre em:** quadro de pedidos da obra escolhida, com 5 colunas: Solicitar → Em cotação → Comprado →
  No almoxarifado → Entregue na frente. No celular, as colunas rolam para o lado.
- **Mostra:** contadores (em cotação, chegando esta semana, atrasados); em cada cartão, material e
  quantidade, frente de serviço, categoria, prioridade, fornecedor, previsão, há quantos dias está na
  coluna e o tempo do pedido até o almoxarifado. **Atrasado** = previsão vencida e ainda "Comprado".
- **Ações:** novo pedido (material do catálogo, quantidade, frente, prioridade) e mover de coluna por
  botão. Para "Comprado": fornecedor (do cadastro) e previsão. Para "No almoxarifado": conferência do
  recebimento (quantidade bate com a nota? material em bom estado? avarias, foto da nota); um "não"
  marca o cartão com alerta. Para "Entregue na frente": confirmar a frente; o cartão sai do quadro
  (filtro "ver entregues").
- **Vazio:** "Nenhum pedido de material nesta obra."
- **Nasce e morre:** você cria; termina em "Entregue na frente". Só você apaga.
- **Estoque (aba "Estoque"):** saldo por material da obra, calculado (entradas − saídas), nunca guardado.
  - **Entrada automática** quando o pedido chega a "No almoxarifado": a conferência pergunta a
    **quantidade recebida** (já vem com a do pedido) e uma **observação** opcional; entra no estoque o
    que chegou de fato (decisão de 07/12/2026, você).
  - **Saída automática** quando o pedido vai para "Entregue na frente": sai o que sobrou daquele lote
    no estoque (o recebido, ou o saldo, se ele já estiver menor por baixas manuais); assim a entrega
    nunca trava nem deixa saldo negativo (decisão de 07/12/2026, você).
  - **Baixa manual** ("Baixa de estoque"): material, quantidade, frente, data (hoje) e observação;
    recusa tirar mais do que o saldo.
  - **Crítico** é saldo no mínimo ou abaixo; contador "Insumos críticos" no topo; filtro "Só críticos".
    Tocar no material abre o histórico de entradas e saídas.

### Qualidade (Gestor e engenheiro de campo) — Fase 5, acrescentada em 08/12/2026
Uma tela com três abas, na obra escolhida, sem nenhum valor em reais; o cliente não vê. Vem do modelo do
curso, adaptado a este app. Construída em quatro etapas: Pendências → FVS → Gemba Walk → Relatório.
- **Pendências (vistoria rápida, pronta):** cada problema visto na obra vira uma pendência numerada por
  obra (#1, #2...), com foto, descrição, local, pavimento, empresa que corrige (do cadastro de
  fornecedores; o campo vê só o nome), responsável que acompanha (texto livre), prazo, data da vistoria
  e quem vistoriou. Fluxo por botões: Pendente → "Colocar em andamento" → "Resolver"; resolver
  **exige a foto da correção** e guarda a data. Observações acumulam com carimbo [DD/MM/AAAA HH:MM], a
  mais nova em cima. **Vencida** = prazo passou e não está resolvida. No topo: Total, Pendentes, Em
  andamento, Resolvidos e "Pendentes por responsável". Filtros: situação, responsável, prazo (Todos,
  Atrasados, Hoje, Esta semana) e busca. Só o gestor exclui (com confirmação).
- **FVS (Ficha de Verificação de Serviço, pronta):** três partes.
  - **Modelos:** o checklist de cada serviço (FVS-01, FVS-02...), com categoria, versão e grupos
    (Pré-execução, Execução, Proteção e acabamento) de itens. Só o gestor cria e edita; editar cria
    versão nova, e as vistorias já feitas guardam a cópia da versão em que foram feitas. Os modelos
    **valem para todas as obras** (cadastro compartilhado, como o catálogo de materiais; decisão
    de 08/12/2026, você).
  - **Vistorias:** escolhe o modelo e o ambiente; cada item (1.1, 1.2, 2.1...) recebe OK, NC ou N.A.
    Barra de progresso (verde OK, vermelho NC, cinza N.A.), "X de Y itens verificados" e
    **% de conformidade = OK ÷ (OK + NC)**, arredondado (N.A. fica fora da conta). Marcar NC abre o
    painel da não conformidade. "Finalizar vistoria" só com todos os itens respondidos; concluída fica
    só para leitura, com selo "✓ Concluída".
  - **Não conformidades:** NC-001, NC-002... por obra, com fotos, problema, solução, severidade (Baixa,
    Média, Alta), responsável, dias em aberto e linha do tempo (quem fez e quando). Fluxo: Aberta →
    Encaminhada → Corrigida → Fechada, ou Reprovar (com motivo) volta para Encaminhada. Aprovar e
    reprovar é só do gestor. Item com NC não volta para OK pela vistoria: trata-se pela NC.
  - No topo da aba: % conforme geral (soma de todos os itens, não média das vistorias), NCs abertas,
    vistorias concluídas e em andamento.
- **Gemba Walk (caça aos desperdícios, pronto):** cada observação tem local, o que foi visto, causa
  raiz, o que será feito, um ou mais dos **7 desperdícios** (Retrabalho, Espera, Transporte,
  Movimentação, Estoque, Superprodução, Processo desnecessário), responsável, prazo (opcional) e foto.
  - Quadro de três colunas (Pendente · Em andamento · Resolvido), movido por botão ou pela lista
    "Mover para", sem arrastar; dá para voltar de coluna (uma ação pode emperrar). No celular as
    colunas empilham.
  - No topo, o **ranking de desperdícios** (quantas observações têm cada tipo, do maior para o menor):
    mostra onde a obra mais perde. Tocar num tipo filtra o quadro.
  - Filtros: tipo, prazo (Vencidos, Hoje, Esta semana, Sem prazo) e busca.
  - Só o gestor exclui (com confirmação).
- **Relatório imprimível**: próxima etapa.

### Relatórios (só o Gestor) — Fase 6, acrescentada em 10/12/2026
O "BI" da obra escolhida: gráficos feitos à mão (CSS e SVG, sem biblioteca), lendo o que os outros
módulos já lançaram. Uma obra por vez, como o resto do app; trocar de obra troca todos os números.
Painel sem dado não quebra: mostra "Painel bloqueado" e diz qual módulo libera. Construído em quatro
etapas (você, 10/12/2026):
1. **Executivo (pronto):** Evolução (% real × % planejado para hoje, pela EAP), Prazo (dias até o
   término da obra) e Custo medido (soma dos boletins dos contratos de empreiteiros; a medição do
   cliente ainda não tem valores). Curva S semana a semana (planejado × real) e PPC geral (atividades
   concluídas da lista da semana cujo dia previsto já chegou; decisão de 12/12/2026). Como a EAP guarda só o % de hoje, o real
   das semanas passadas é **estimado** (cada atividade sobe em linha reta do início até hoje), e a tela
   diz isso.
2. Ritmo e produção (PPC por semana, Pareto das causas, clima e efetivo).
3. Contratos e medições; Materiais.
4. Qualidade e entrega; filtros por empresa e período; modo impressão.

## Unidade principal

**obra** — vai existir mais de uma? **sim** (você toca 12 ao mesmo tempo — você). Alguém trabalha em
mais de uma ao mesmo tempo? **sim** — você em todas; o engenheiro de campo pode estar em mais de uma
`[DESCOBRIR NO USO: quantas obras cada engenheiro de campo toca]`.

## Perfis de usuário

- **Gestor (você):** toca todas as obras, cuida do dinheiro, dos contratos e da medição · primeira
  tela: Painel do dia (computador).
- **Engenheiro de Campo (você):** lança o diário com fotos, controla os equipamentos e atualiza o
  avanço do cronograma; **não vê valores nem contratos** · primeira tela: Diário de hoje (celular).
- **Cliente (você):** dono da obra (síndico, prefeitura, contratante) · vê avanço e fotos, **não vê
  custo** · primeira tela: a obra dele.

### Matriz de permissões

> **Substituída em 13/12/2026** por `docs/permissoes/QUEM-PODE-O-QUE.md`, que manda onde houver
> diferença (ex.: o Engenheiro de Campo agora vê Materiais e Fornecedores; a foto nasce escondida).

| Ação | Gestor | Engenheiro de Campo | Cliente |
|---|---|---|---|
| Obras que enxerga | todas | só as dele | só a dele |
| Valor do contrato da obra | vê, edita | **não vê** | **não vê** |
| Pagamentos, notas fiscais, conciliação, fornecedores | vê, cria, edita | **não vê** | **não vê** |
| Diário (efetivo, atividades, ocorrências) | vê e edita tudo | **cria e edita o próprio** | **não vê** |
| Fotos | vê tudo, esconde do cliente | cria | **vê as visíveis ao cliente** |
| Equipamentos | vê, cadastra, edita | **vê e move de obra / muda situação** | não vê |
| Cronograma (serviços, datas, % realizado) | vê, cria, edita | **vê e atualiza o % realizado** | não vê |
| Preço dos serviços e medição | vê, cria, edita | **não vê** | **não vê** |
| Planejamento da semana | vê, cria, edita | **vê, cria, marca como feito** | não vê |
| Materiais (pedidos e estoque) | vê, cria, move | **não vê (por enquanto)** `[confirmar]` | não vê |
| Qualidade (pendências, FVS, Gemba) | vê, cria, move, exclui | **vê, cria, move** (sem excluir) | não vê |
| % de avanço da obra | vê | vê | **vê** |
| Apagar qualquer registro | **só o gestor** | não | não |
| Gerenciar usuários e equipes | **só o gestor** | não | não |
| Quem não fez login | **não vê nada** | | |

**Para você confirmar item por item (dinheiro e dado de terceiro):**
- O engenheiro de campo **não vê nenhum valor nem contrato** (você): nem pagamento, nem nota, nem preço
  de serviço, nem medição, nem valor do contrato, nem valor de locação de equipamento.
- O engenheiro de campo **vê as quantidades** do cronograma (ex.: "Pintura — 4.500 m²"), sem preço.
  `[confirmar: quantidade sem preço pode?]`
- O cliente **não vê custo** (você). Pela proposta ele também não vê o texto do diário nem o
  cronograma detalhado, só o % de avanço e as fotos. `[confirmar]`
- Toda foto nasce **visível ao cliente**, e você esconde as que quiser. `[confirmar: ou nasce escondida?]`

## Fluxo de cadastro

1. A pessoa (engenheiro de campo ou cliente) cria a conta com e-mail e senha.
2. Entra sem perfil e não vê dado nenhum: aparece "Conta aguardando liberação do gestor".
3. Você escolhe o perfil e em quais obras ela entra.

## Ferramentas e custo

| Peça | Para que serve | Custo |
|---|---|---|
| Claude | construir o sistema | a assinatura que você já tem |
| React + Vite | a interface | grátis |
| Supabase | banco, login e arquivos (fotos, PDFs) | grátis no começo; **plano Pro (US$ 25/mês) quando os arquivos passarem de 1 GB** |
| Vercel | colocar no ar | grátis |
| GitHub | guardar o código | grátis |

**Conta das fotos (estimativa da IA):** 12 obras × ~10 fotos por dia × 22 dias ≈ 2.600 fotos por mês;
comprimidas (~200 KB cada) dão ~500 MB por mês. O espaço grátis (1 GB) acaba em uns 2 meses.
**Total por mês:** R$ 0 no começo; depois, por volta de US$ 25 (Supabase Pro), mais domínio próprio
se quiser (uns R$ 40 por ano).
**O que custaria a alternativa pronta:** para 12 obras, as opções com preço publicado ficam na casa de
R$ 430 a R$ 800 por mês (ver Benchmark).
**Quanto você paga ou pagaria hoje:** `[PENDENTE]`

## Prazo

- **Quer usar de verdade em:** `[PENDENTE]`
- **Horas por semana disponíveis:** `[PENDENTE]`

---

# 2. Insights do Mercado

## Benchmark

Preços vistos em busca na web em 06/12/2026, nas páginas dos fornecedores ou em comparativos.
Página de venda muda; confirme antes de decidir.

### ConstruSoft
- Site: construsoftbr.com · Preço: plano Pro R$ 479,99/mês, usuários e obras ilimitados.
- Faz bem: preço fixo, sem limite de obras (cabe nas suas 12).
- Falta: segundo o próprio site, o diário de obra é simples.

### MF
- Site: mfconstrutora.com.br · Preço: plano Básico R$ 297/mês com até 5 obras, R$ 19/mês por obra
  extra (para 12 obras: ~R$ 430/mês).
- Faz bem: diário de obra por voz e IA.

### Obra Prima
- Site: obraprima.eng.br · Preço: a partir de R$ 399,20/mês (segundo um comparativo, o plano de
  entrada tem 2 obras e 1 usuário).

Outros vistos: Constrools (R$ 147 a R$ 250/mês, até 10 obras — não cabe nas 12), ConstruXion
(R$ 790/mês, até 5 obras, com medição e Curva S), GO Gestão de Obras e SmartObra360 (entrada de
R$ 50 a R$ 60, com poucas obras). Sienge, Prevision e Vobi: preço só sob consulta.

`[PENDENTE: como cada um faz a conciliação pagamento ↔ nota fiscal — a busca não mostrou isso como recurso central de nenhum]`

## Por que ainda vale construir o meu

Proposta da IA, para você confirmar: **nenhum dos que apareceram tem como tela principal a conciliação
pagamento ↔ nota fiscal junto com o campo das 12 obras no mesmo painel, e para 12 obras os prontos
custam de R$ 430 a R$ 800 por mês.** O seu faz uma fração do que eles fazem, mas exatamente a parte
que você usa, do seu jeito.

`[PENDENTE: você já tentou algum sistema? Qual e por que não deu certo?]`

## Referências de interface

- **Gosta de / odeia:** `[DESCOBRIR NO USO]`
- **Usa mais em:** gestor no **computador do escritório**; engenheiro de campo no **celular, no
  canteiro**; cliente no celular. Telas do campo pensadas primeiro para o celular: botões grandes,
  pouca digitação, foto direto da câmera.
- **Cor principal:** verde musgo `#5B6B3A` com amarelo `#F5C518` de destaque, da logo da LQZ Engenharia (decisão de 06/12/2026).
- **Tema:** claro (funciona melhor no sol do canteiro).
- **Logo:** sem logo por enquanto.

---

# 3. Arquitetura

## Mapa de telas

```
Login
├── Gestor
│   ├── Painel do dia (início)
│   ├── Conciliação  (+ Pagamento, + Nota)
│   ├── Obras  →  Obra (Resumo · Diário · Cronograma · Equipamentos · Medição · Financeiro · Equipe)
│   │                ├── Medição do mês
│   │                └── Serviços da obra (o cronograma com preços)
│   ├── Campo: Diário · Equipamentos · Semana · Materiais (da obra escolhida)
│   └── Mais: Pagamentos · Notas fiscais · Fornecedores · Usuários · Meu perfil
├── Engenheiro de Campo
│   ├── Diário de hoje (início)  →  + Fotos
│   ├── Semana (planejamento e cronograma das obras dele)
│   ├── Equipamentos (das obras dele)
│   └── Mais: Diários anteriores · Meu perfil
└── Cliente
    ├── Minha obra (início): % de avanço + fotos recentes
    ├── Fotos
    └── Meu perfil
```

**Navegação:** computador com menu lateral (gestor: Painel · Conciliação · Obras · Campo · Mais = 5);
celular com barra inferior (gestor: Painel · Conciliação · Obras · Campo · Mais; engenheiro de campo:
Hoje · Semana · Equipamentos · Mais; cliente: Obra · Fotos · Perfil).

## Processos automáticos (2, o teto da v1)

### Situação da conciliação se atualiza sozinha
- **Gatilho:** um vínculo pagamento ↔ nota é criado ou desfeito.
- **Passos:** 1. soma os valores vinculados ao pagamento e à nota. 2. compara com o valor de cada um.
- **Resultado:** o pagamento vira "Sem nota", "Parcial" ou "Conciliado"; a nota vira "Sem pagamento",
  "Parcial" ou "Paga". Os contadores mudam na hora.
- **Se der errado:** o vínculo não é gravado e aparece "Não foi possível vincular. Tente de novo." —
  nada fica pela metade.

### % de avanço da obra se recalcula sozinho
- **Gatilho:** o engenheiro de campo (ou você) muda o % realizado de um serviço do cronograma.
- **Passos:** 1. pega o % realizado de cada serviço. 2. pondera pelo valor de cada serviço no contrato
  (o cálculo é feito dentro do banco, sem mostrar preço a ninguém).
- **Resultado:** o % de avanço da obra muda, e o cliente vê o número novo.
- **Se der errado:** o % do serviço não é gravado e aparece o aviso para tentar de novo.

**Regras (não são processos):** medição "Aprovada" fica travada; nota com mesmo fornecedor e número
não entra duas vezes; um diário por obra por dia; uma medição por obra por mês.

## Modelagem de dados (resumo — detalhe no PRD-BACKEND.md)

16 tabelas: `profiles`, `obras`, `obras_contratos`, `membros`, `fornecedores`, `pagamentos`,
`notas_fiscais`, `pagamento_notas` (o vínculo), `diarios`, `fotos`, `equipamentos`, `servicos`,
`servicos_precos`, `atividades`, `medicoes`, `medicao_itens`.

**Fase 4 (07/12/2026):** `materiais` (catálogo, compartilhado entre as obras, como `fornecedores`),
`pedidos` e `pedido_historico` (com `obra_id`); depois, para o estoque, `insumos` e `movimentos`
(com `obra_id`). Mais 5 tabelas.

**Fase 5 (08/12/2026):** `pendencias`, `fvs_vistorias` e `nao_conformidades` (com `obra_id`) e
`fvs_modelos` (cadastro compartilhado, sem `obra_id`, decisão de 08/12/2026); e `gemba_observacoes`
(com `obra_id`; os tipos de desperdício numa lista de texto com CHECK dos 7).
O campo lê a empresa da pendência por uma view só com id e nome dos fornecedores.

**Isto passa bastante do teto de 7 tabelas da v1.** A IA recomenda manter, porque cada módulo foi uma
dor que você citou, mas construir **em fases** (financeiro → campo → medição), com cada fase no ar antes
da próxima. Preço e valor de contrato ficam em tabelas separadas (`servicos_precos`,
`obras_contratos`) só para o engenheiro de campo não conseguir enxergar, nem por acidente.

## A pergunta de um ano

Proposta da IA: **"Quanto eu gastei em cada obra, por categoria (material, mão de obra, equipamento,
serviço) e por fornecedor, comparado com quanto eu medi — e quantos homens-dia cada obra consumiu?"**
Para responder, desde o primeiro dia: todo pagamento guarda **obra, fornecedor e categoria**; toda
medição guarda o valor do mês; todo diário guarda o **efetivo**. `[confirmar: é essa a pergunta?]`

## Melhorias para a v2

- **Conciliação com o extrato do banco** (arquivo OFX) — depende de saber o banco e como você exporta.
- **Ler a nota pelo XML e preencher sozinho** número, CNPJ, valor e data.
- **Receber nota e comprovante direto do WhatsApp ou do e-mail** — exige integração paga.
- **Histórico de movimentação de cada equipamento** (por onde passou) — a v1 guarda só onde está agora.
- **Cronograma com dependências e Curva S.**

---

# A conta que vai chegar depois

- `[PENDENTE: horas por semana gastas hoje com conciliação, campo e medição]` — custo: sem isso não dá
  para saber se o sistema está pagando o esforço.
- `[PENDENTE: "conciliação bancária" inclui conferir com o extrato do banco?]` — custo: se sim, entra
  uma tela e uma tabela de extrato; hoje está na v2.
- `[PENDENTE: prazo e horas por semana para construir]` — custo: são 16 tabelas em 3 fases; sem prazo
  não dá para saber se cabe.
- `[PENDENTE: quais sistemas você já tentou e por que não deram certo]` — custo: é o que define o diferencial.
- `[PENDENTE: quanto você pagaria por um sistema pronto]` — custo: é a régua do retorno.
- `[PENDENTE: você já conversou com os engenheiros de campo e algum cliente sobre usar o sistema?]` —
  custo: se o campo não lançar, a Fase 2 inteira fica vazia. **É o maior risco do projeto.**

# Decidir depois de usar

- `[DESCOBRIR NO USO: até quando o engenheiro de campo pode corrigir o diário]` — por enquanto: 7 dias;
  depois disso, só o gestor.
- `[DESCOBRIR NO USO: quantas obras cada engenheiro de campo toca]` — por enquanto: quantas o gestor liberar.
- `[DESCOBRIR NO USO: colar a planilha de serviços em vez de digitar]` — por enquanto: item a item.
- `[DESCOBRIR NO USO: categorias de pagamento]` — por enquanto: Material, Mão de obra, Equipamento,
  Serviço terceirizado, Taxas e outros.
- `[DESCOBRIR NO USO: referências visuais]` — por enquanto: tema claro, azul `#1F5FA8`.
