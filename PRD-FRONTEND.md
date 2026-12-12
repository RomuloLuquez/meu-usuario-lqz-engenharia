# PRD Frontend — LQZ Engenharia

> Especificação da interface. Quem constrói lê este arquivo.
> Nesta fase não existe banco: as telas funcionam com os dados de exemplo do fim deste arquivo.
> Fonte das decisões: `PLANO-DO-PROJETO.md`.

## O que o sistema é

Gestão de várias obras ao mesmo tempo, com tudo separado por obra: conciliação de pagamentos com notas
fiscais, diário com efetivo e fotos, equipamentos, cronograma com planejamento da semana e medição
mensal. O gestor usa principalmente **no computador, no escritório**; o engenheiro de campo e o
cliente usam **no celular** (o engenheiro de campo, no canteiro).

## Padrão técnico

- React + Vite (versões atuais), sem biblioteca de componente pronta.
- Visual a partir de um `index.css` próprio.
- Navegação por estado, sem endereço no navegador.
- Identidade LQZ (06/12/2026): verde musgo `#5B6B3A` (principal) e amarelo `#F5C518` (destaque), tema claro, logo de dois telhados. Atenção em laranja `#E07B00`.
- Computador: menu lateral à esquerda. Celular: barra inferior fixa (gestor 5 itens; engenheiro de
  campo 4; cliente 3).
- Telas do engenheiro de campo pensadas primeiro para o celular: botões grandes, pouca digitação, foto
  direto da câmera.
- Valores no formato `R$ 1.234,56`; datas no formato `06/12/2026`.
- **Multi-obra (decisão de 06/12/2026):** seletor de obra sempre visível no topo, em todos os perfis.
  Trocar de obra recarrega a tela inteira com os dados dela; a obra escolhida volta quando o app
  reabre. Nenhuma tela mostra dados de duas obras juntas, exceto o **Comparativo das obras**.
  Quem tem uma obra só vê o nome dela no topo, sem seletor.

## Perfis

- **Gestor:** entra no Painel do dia. Vê todas as obras, uma de cada vez (pelo seletor), e as compara
  na tela Comparativo das obras.
- **Engenheiro de Campo:** entra no Diário de hoje. Vê só as obras em que foi incluído. **Nenhum valor
  em reais e nenhum contrato aparece para ele, em tela nenhuma.**
- **Cliente:** entra em Minha obra. Vê só a obra dele: % de avanço e fotos visíveis. Nenhum custo.
- **Pendente:** conta criada e ainda não liberada. Vê só o aviso de liberação.

## Mapa de navegação

```
Login
├── Gestor: Painel do dia · Conciliação · Obras · Comparativo das obras · Relatórios · Campo (Diário, Planejamento, Equipamentos, Materiais, Qualidade) · Mais (Pagamentos, Notas fiscais, Fornecedores, Usuários, Meu perfil)
├── Engenheiro de Campo: Diário de hoje · Planejamento · Equipamentos · Mais (Qualidade, Diários anteriores, Meu perfil)
├── Cliente: Minha obra · Fotos · Meu perfil
└── Pendente: aviso "Conta aguardando liberação do gestor"
```

## Listas fechadas (o texto da tela é idêntico ao do banco)

| Campo | Valores |
|---|---|
| Situação da obra | Em andamento, Paralisada, Concluída |
| Tipo da obra | Apartamento, Praça, Escola, Campo, Quadra, Outro |
| Forma de pagamento | PIX, Boleto, Transferência, Cartão, Dinheiro |
| Categoria do pagamento | Material, Mão de obra, Equipamento, Serviço terceirizado, Taxas e outros |
| Situação do pagamento | Sem nota, Parcial, Conciliado, Dispensa nota |
| Situação da nota | Sem pagamento, Parcial, Paga |
| Nota recebida por | E-mail, WhatsApp, Em mãos |
| Clima do diário | Sol, Nublado, Chuva, Chuva forte |
| Origem do equipamento | Próprio, Locado |
| Situação do equipamento | Em uso, Parado, Em manutenção, Devolvido |
| Situação da atividade | Planejada, Em andamento, Concluída, Não feita |
| Situação da medição | Rascunho, Enviada, Aprovada |
| Perfil | Gestor, Engenheiro de Campo, Cliente, Pendente |
| Papel na obra | Engenheiro de Campo, Cliente |
| Situação do pedido de material (Fase 4) | Solicitar, Em cotação, Comprado, No almoxarifado, Entregue na frente |
| Prioridade do pedido (Fase 4) | Normal, Crítico |
| Categoria do material (Fase 4) | Grosso, Acabamento, Instalações |
| Tipo do movimento de estoque (Fase 4) | Entrada, Saída |
| Origem do movimento de estoque (Fase 4) | Pedido, Manual |
| Tipo da restrição (Planejamento) | Material, Mão de Obra, Método, Equipamento, Projeto, Segurança, Logística |
| Situação da pendência (Qualidade) | Pendente, Em andamento, Resolvido |
| Categoria do modelo de FVS | Impermeabilização, Estrutura, Instalações, Acabamento |
| Grupo do modelo de FVS (sugestão) | Pré-execução, Execução, Proteção e acabamento |
| Resposta do item de FVS | OK, NC, N.A. |
| Situação da vistoria de FVS | Em andamento, Concluída |
| Severidade da não conformidade | Baixa, Média, Alta |
| Tipo de desperdício (Gemba Walk) | Retrabalho, Espera, Transporte, Movimentação, Estoque, Superprodução, Processo desnecessário |
| Situação da observação de Gemba | Pendente, Em andamento, Resolvido |
| Situação da não conformidade | Aberta, Encaminhada, Corrigida, Fechada |

Etiquetas coloridas: **verde** = Conciliado, Paga, Aprovada, Em andamento (obra), Concluída (atividade),
Em uso · **amarelo** = Parcial, Enviada, Paralisada, Parado, Em andamento (atividade), Planejada ·
**vermelho** = Sem nota, Sem pagamento, Não feita, Em manutenção, atrasado · **cinza** = Dispensa nota,
Rascunho, Concluída (obra), Devolvido.

---

## Tela: Login

**Quem acessa:** todos, antes de entrar.

**O que aparece**
Nome do sistema, campo de e-mail, campo de senha, botão Entrar, link Criar conta.

**Ações**
- **Entrar:** valida e leva para a tela inicial do perfil.
- **Criar conta:** pede nome, e-mail e senha; cadastra e mostra o aviso de conta pendente.

---

## Tela: Conta aguardando liberação

**Quem acessa:** perfil Pendente.

**O que aparece**
"Conta aguardando liberação do gestor. Assim que ele liberar, você verá as obras em que trabalha."
Botão Sair.

---

## Tela: Painel do dia

**Quem acessa:** Gestor.
**Chega aqui por:** tela inicial do gestor; item "Painel" do menu.

**O que aparece**
**Mostra só a obra escolhida no seletor** (decisão de 06/12/2026). Botão "Comparar obras" leva ao
Comparativo das obras.

1. **Faixa da conciliação:** "Pagamentos sem nota: N (R$ X)" e "Notas sem pagamento: N (R$ Y)".
   Clicar abre a Conciliação.
2. **Quadro das obras de hoje**, uma linha por obra Em andamento:

| Coluna | Observação |
|---|---|
| Obra | nome e tipo |
| Diário de hoje | "Lançado" (verde) ou "Falta" (vermelho) |
| Efetivo hoje | próprio + terceiros, do diário de hoje; "—" se não lançado |
| Equipamentos | quantos na obra; ícone de alerta se algum locado vence a devolução em até 3 dias ou já venceu |
| Semana | atividades concluídas / total da semana; quantas "Não feita" ou atrasadas |
| Avanço | % de avanço da obra, em barra |

3. Totais no rodapé do quadro: efetivo total hoje (todas as obras) e equipamentos em uso.

**Ordem e filtro**
Obras com problema primeiro (diário faltando, atividade atrasada, locação vencendo), depois as demais
por nome. Filtro por tipo de obra.

**Ações**
- **Clicar numa obra:** abre a tela Obra na aba Resumo.

**Estado vazio**
"Nenhuma obra em andamento. Cadastre a primeira obra para ver o painel."

---

## Tela: Conciliação

**Quem acessa:** Gestor.
**Chega aqui por:** item "Conciliação" do menu; faixa da conciliação no Painel do dia.

**O que aparece**
1. Mostra só a obra escolhida no seletor do topo (decisão de 06/12/2026). Filtro de fornecedor.
2. Três contadores: **Pagamentos sem nota** (quantidade e R$), **Notas sem pagamento** (quantidade e
   R$), **Conciliado no mês** (R$ do mês atual).
3. Botões **+ Pagamento** e **+ Nota**.
4. Duas colunas no computador (no celular, duas abas: "Pagamentos" e "Notas"):
   - **Pagamentos pendentes** (Sem nota ou Parcial), mais antigos primeiro. Cartão: data, fornecedor,
     obra, valor, quanto falta vincular, etiqueta, "há N dias sem nota".
   - **Notas pendentes** (Sem pagamento ou Parcial), mais antigas primeiro. Cartão: número, emissão,
     fornecedor, obra, valor, quanto falta vincular, etiqueta.

**Ações**
- **Clicar num pagamento:** seleciona. Na coluna de notas, as do **mesmo fornecedor** sobem com a marca
  "Sugestão", a de valor mais próximo primeiro.
- **Vincular** (com um pagamento e uma nota selecionados): pergunta o valor do vínculo (padrão: o menor
  entre o que falta em cada um), grava, e os dois cartões mudam de situação na hora. Completos saem da lista.
- **Dispensa nota** (no cartão do pagamento): pede o motivo (ex.: "diária paga com recibo") e tira o
  pagamento da lista.
- **+ Pagamento / + Nota:** abrem os formulários; ao salvar, voltam com o item novo na lista.

**Estado vazio**
"Tudo conciliado. Nenhum pagamento sem nota e nenhuma nota sem pagamento."

---

## Tela: Novo pagamento (formulário)

**Quem acessa:** Gestor.

| Campo | Tipo | Obrigatório | Observação |
|---|---|---|---|
| Comprovante | arquivo (foto ou PDF) | sim | no celular, abre câmera ou arquivos |
| Obra | escolha | sim | obras Em andamento e Paralisadas |
| Fornecedor | escolha com busca | não | com "+ Novo fornecedor" ali mesmo; vazio só para mão de obra avulsa |
| Data do pagamento | data | sim | padrão: hoje |
| Valor | dinheiro | sim | maior que zero |
| Forma | escolha | sim | PIX, Boleto, Transferência, Cartão, Dinheiro |
| Categoria | escolha | sim | Material, Mão de obra, Equipamento, Serviço terceirizado, Taxas e outros |
| Descrição | texto curto | não | ex.: "cimento e areia" |

**Ações**
- **Salvar:** grava como "Sem nota" e mostra "Pagamento salvo".
- **Salvar e lançar outro:** grava e limpa, mantendo a obra.
- **Cancelar.**

---

## Tela: Nova nota fiscal (formulário)

**Quem acessa:** Gestor.

| Campo | Tipo | Obrigatório | Observação |
|---|---|---|---|
| Arquivo da nota | arquivo (PDF, XML ou foto) | sim | |
| Obra | escolha | sim | |
| Fornecedor | escolha com busca | sim | com "+ Novo fornecedor" |
| Número da nota | texto | sim | |
| Data de emissão | data | sim | |
| Valor total | dinheiro | sim | maior que zero |
| Recebida por | escolha | não | E-mail, WhatsApp, Em mãos |

**Ações**
- **Salvar:** grava como "Sem pagamento". Se já existir nota com o mesmo fornecedor e número, não grava
  e avisa: "Esta nota já foi cadastrada (obra X, em dd/mm/aaaa)."
- **Cancelar.**

---

## Tela: Pagamentos / Notas fiscais (listas)

**Quem acessa:** Gestor.
**Chega aqui por:** Mais → Pagamentos / Notas fiscais; aba Financeiro da obra (já filtrada).

**O que aparece**
Filtros (obra, mês, situação; categoria nos pagamentos), botão de novo, lista com os campos principais
e etiqueta de situação. Rodapé com a soma dos filtrados.

**Ações**
- **Clicar num item:** abre o detalhe: todos os campos, o arquivo (aberto na tela, com botão para
  baixar) e os vínculos, cada um com "Desfazer vínculo". Botões Editar e Excluir (excluir só sem vínculo).

**Estado vazio**
"Nenhum pagamento lançado. Toque em + Pagamento para subir o primeiro comprovante." /
"Nenhuma nota cadastrada. Toque em + Nota quando chegar a próxima."

---

## Tela: Obras

**Quem acessa:** Gestor.

**O que aparece**
Filtro de situação (padrão: Em andamento) e de tipo. Botão + Obra. Cartões: nome, tipo, contratante,
etiqueta de situação, barra de % de avanço.

**Ações**
- **+ Obra:** nome, código/apelido (ex.: APTO302), tipo, contratante (o cliente), endereço, data de início, previsão de término, situação, e
  **valor do contrato** (só o gestor vê este campo).
- **Clicar numa obra:** abre a tela Obra.

**Estado vazio**
"Nenhuma obra cadastrada. Comece criando a primeira obra."

---

## Tela: Comparativo das obras

**Quem acessa:** Gestor.
**Chega aqui por:** botão "Comparar obras" do Painel do dia; menu Mais.

A única tela que mostra obras lado a lado. Uma linha por obra: código e nome, situação, % de avanço,
diário de hoje (Lançado/Falta), efetivo de hoje, pagamentos sem nota, notas sem pagamento, alertas de
locação e valor do contrato. Tocar numa linha escolhe a obra e abre o Painel do dia dela.

---

## Tela: Relatórios (Fase 6, 10/12/2026)

**Quem vê:** só o Gestor (tem valor em reais).
**Chega aqui por:** item "Relatórios" do menu lateral; no celular, em Mais.
**Mostra (etapa 1, Executivo):** três números (Evolução, Prazo, Custo medido), a Curva S (planejado em
cinza tracejado, real em musgo com área, linha amarela em "hoje") e o PPC geral em rosca. Desktop: Curva
S e PPC lado a lado; celular: tudo empilhado, a Curva S rola para o lado dentro do cartão.
**Regras:** contas em `src/lib/bi.js`; dados por `dadosDoBi()` em `dados.js` (só a obra escolhida).
Gráfico sem dado = cartão "Painel bloqueado" com o módulo que libera; nunca NaN (sem base = "—").
**Estados:** carregando; erro com "Tentar de novo"; vazio (nenhum painel com dado) com atalhos para
Planejamento e Empreiteiros.

## Tela: Obra (com abas)

**Quem acessa:** Gestor (todas as abas); Engenheiro de Campo (abas Diário, Cronograma, Equipamentos,
das obras dele — chega pela Semana ou pelo Diário).

**O que aparece**
Cabeçalho: nome, tipo, situação, % de avanço. Abas:
- **Resumo** (gestor): datas, valor do contrato, total pago, total medido (medições aprovadas),
  pendências de conciliação, efetivo dos últimos 7 dias, último diário.
- **Diário:** diários desta obra.
- **Cronograma:** os serviços com início e fim previstos e % realizado (ver tela Semana e cronograma).
- **Equipamentos:** os equipamentos que estão nesta obra.
- **Medição** (gestor): medições por mês, "Nova medição", "Serviços da obra".
- **Financeiro** (gestor): pagamentos e notas desta obra.
- **Equipe** (gestor): quem está na obra (nome, papel), "Adicionar pessoa", "Remover da obra".

---

## Tela: Diário de hoje

**Quem acessa:** Engenheiro de Campo (tela inicial); Gestor (pela tela Dia).

**O que aparece**
Se a pessoa está em mais de uma obra: escolha da obra no topo (lembra a última). O formulário do dia,
em blocos grandes:

| Campo | Tipo | Obrigatório | Observação |
|---|---|---|---|
| Data | data | sim | hoje, fixa |
| Clima | botões | sim | Sol, Nublado, Chuva, Chuva forte |
| Efetivo próprio | número | sim | botões − e + |
| Efetivo terceiros | número | sim | botões − e + |
| Atividades do dia | texto | sim | |
| Ocorrências | texto | não | ex.: "faltou areia", "chuva parou a concretagem" |
| Fotos | fotos | não | botão grande "Tirar foto"; várias; legenda opcional |

Abaixo do formulário, atalho **"Atividades desta semana"**: a lista da semana desta obra com o botão
de marcar cada uma como Concluída ou Não feita, sem sair da tela.

**Ações**
- **Salvar diário:** grava e mostra "Diário de hoje salvo". Se o de hoje já existe, a tela abre nele.
- **Tirar foto:** sobe comprimida e mostra a miniatura na hora.

**Regras por perfil**
- **Engenheiro de Campo:** edita o próprio diário até 7 dias depois da data; depois, só vê.
- **Gestor:** edita sempre; em cada foto tem a chave "Visível ao cliente".

---

## Tela: Diário (lista) e Dia

**Quem acessa:** Gestor (Campo → Diário, todas as obras); Engenheiro de Campo (Mais → Diários
anteriores, só as obras dele).

**O que aparece**
Filtro de obra e período. Lista mais recente primeiro: obra, data, quem lançou, efetivo, clima, primeira
linha das atividades, número de fotos. Clicar abre o **Dia**: todos os campos e as fotos em grade
(tocar abre em tela cheia).

**Ações**
- **Excluir foto / excluir diário:** só o Gestor, com confirmação.

**Estado vazio**
"Nenhum diário lançado ainda."

---

## Tela: Equipamentos

**Quem acessa:** Gestor (todas as obras); Engenheiro de Campo (só os que estão nas obras dele).

**O que aparece**
Filtro de obra e de situação (padrão: tudo menos Devolvido). Lista agrupada por obra. Cada linha:

| Campo | Tipo | Obrigatório | Observação |
|---|---|---|---|
| Nome | texto | sim | ex.: "Betoneira 400 L" |
| Código ou placa | texto | não | |
| Origem | escolha | sim | Próprio, Locado |
| Locadora | escolha (fornecedor) | não | só Locado; **só o gestor vê** |
| Obra onde está | escolha | não | vazio = "No depósito" |
| Situação | escolha | sim | Em uso, Parado, Em manutenção, Devolvido |
| Chegou na obra em | data | não | |
| Devolver até | data | não | só Locado; em vermelho se venceu, em amarelo se vence em até 3 dias |
| Observação | texto | não | |

**Ações**
- **+ Equipamento:** só o Gestor.
- **Mover para outra obra:** Gestor e Engenheiro de Campo (o engenheiro só entre as obras dele ou
  "No depósito"); muda a obra e a data de chegada para hoje.
- **Mudar situação:** Gestor e Engenheiro de Campo.
- **Editar todos os campos / Excluir:** só o Gestor.

**Estado vazio**
"Nenhum equipamento cadastrado nesta obra."

---

## Tela: Planejamento (Last Planner) — substitui "Semana e cronograma" (07/12/2026)

**Quem acessa:** Gestor (Campo → Planejamento) e Engenheiro de Campo (Planejamento), na obra escolhida.
Sem nenhum valor em reais. O Cliente não vê.

Quatro abas, que leem **a mesma lista de atividades** (a EAP da obra): **EAP → Longo prazo → Médio
prazo → Curto prazo**. O que muda numa aba aparece nas outras.

**Aba EAP (pronta):** árvore das atividades com código automático (1, 1.1, 1.1.1, pela ordem; a
arquivada não tem código e não fura a numeração), datas, dias úteis, % e situação.

| Campo | Tipo | Obrigatório | Observação |
|---|---|---|---|
| Atividade | texto | sim | até 120 letras |
| Início | data | sim | nasce com hoje |
| Término | data | sim | não pode ser antes do início; mostra os dias úteis |
| Fica dentro de | escolha | não | vazio = grupo do primeiro nível; não pode ser ela mesma nem uma filha |

- Tocar numa atividade abre: **Editar**, **+ Subatividade**, **Arquivar** (pede confirmação; as
  filhas saem junto) ou **Desarquivar** (marcando "Mostrar arquivadas").
- Dias úteis: pelo calendário da obra (padrão segunda a sexta), sempre sem os feriados nacionais
  (Carnaval e Sexta-feira Santa incluídos).
- Vazio: "Esta obra ainda não tem EAP" com o botão **Primeira atividade**.

**Aba Longo prazo (pronta):** o cronograma da EAP.

- Dois números no topo: **Avanço real** (média das atividades pesada pelos dias úteis) e **Previsto
  para hoje** (pelas datas, linear nos dias úteis). Atividade atrasada = real abaixo do previsto.
- Tela larga: barras sobre colunas de **Semanas** (segunda a domingo) ou **Meses**; parte cheia = real,
  risco escuro = previsto hoje, linha amarela = hoje, vermelho = atrasada. Celular: lista com datas,
  dias úteis, barra de % e o previsto.
- Tocar numa atividade abre **Avanço real (%)** (teclado numérico, 0 a 100). Grupo com filhas não
  recebe %: é calculado pelas filhas.
- Botão **Calendário: …** abre o calendário da obra: dias de trabalho (pelo menos um) e feriados da
  obra (remover pede confirmação). Vale para todas as abas desta obra.
- Linha de base (previsto congelado x replanejado) fica para depois.

**Aba Médio prazo (pronta):** o Lookahead, um quadro com uma coluna por semana a partir desta.

- Filtros: **Semanas à frente** (3 a 6, padrão 4), **Responsável** e **Mostrar resolvidas**.
- Dois números: **Restrições abertas** e **Com prazo vencido** (vermelho quando houver).
- Cartão: tipo (cor e ícone próprios), o que impede, a atividade (código e nome), quem resolve, prazo
  ("vencida" em vermelho). Setas **←** e **→** mudam de semana; na semana atual a seta para trás fica apagada
  (aparece, mas não funciona).
- Aberta de semana passada aparece nesta semana ("veio de semana passada"); resolvida de semana passada
  não aparece; depois da última coluna, só a contagem.
- **+ Restrição**: atividade impedida, o que impede (até 160 letras), tipo, resolver até (nasce com
  hoje) e quem resolve, todos obrigatórios. Entra na semana em que a atividade começa (ou nesta).
- Tocar no cartão: **Marcar como resolvida** / **Reabrir**, **Editar**, **Excluir** (pede confirmação e
  sugere resolver no lugar, para ficar o histórico).
- Restrição de atividade arquivada sai do quadro junto com ela.
- Vazio: sem EAP, "Ir para a EAP"; sem restrição, **Primeira restrição**.

**Aba Curto prazo:** na próxima etapa (Kanban da semana com PPC e causa do não realizado). Até lá,
mostra a lista da semana abaixo.

### Como era (vale até as abas Longo e Curto prazo ficarem prontas)

**Quem acessa:** Gestor (Campo → Semana, todas as obras); Engenheiro de Campo (Semana, obras dele).

**O que aparece**
Escolha da obra e da semana (padrão: semana atual, de segunda a domingo). Duas partes:

**1. Planejamento da semana** — atividades previstas:

| Campo | Tipo | Obrigatório | Observação |
|---|---|---|---|
| Descrição | texto | sim | ex.: "Assentar piso da sala 4" |
| Serviço do cronograma | escolha | não | liga a atividade a um serviço |
| Responsável | texto | não | nome do encarregado ou da equipe |
| Dia previsto | data | não | dentro da semana |
| Situação | escolha | sim | Planejada, Em andamento, Concluída, Não feita |
| Motivo | texto | não | pedido quando vira "Não feita" |

**2. Cronograma** — os serviços da obra, cada um com: item, descrição, unidade, quantidade, início
previsto, fim previsto, **% realizado**, e uma barra comparando o realizado com o previsto para hoje
(vermelha se atrasado). Sem nenhum preço.

**Ações**
- **+ Atividade:** Gestor e Engenheiro de Campo.
- **Marcar situação da atividade:** Gestor e Engenheiro de Campo.
- **Copiar da semana anterior:** traz as atividades não concluídas da semana passada como Planejada.
- **Atualizar % realizado** de um serviço: Gestor e Engenheiro de Campo (de 0 a 100, só para mais,
  exceto o gestor, que pode corrigir para menos). Ao salvar, o % de avanço da obra se recalcula.
- **Criar e editar serviços do cronograma** (descrição, quantidades, datas): só o Gestor, na tela
  Serviços da obra.

**Estado vazio**
"Nenhuma atividade planejada para esta semana." / "Esta obra ainda não tem cronograma. O gestor cadastra
os serviços em Obras → Medição → Serviços da obra."

---

## Tela: Qualidade (Fase 5, 08/12/2026)

**Quem acessa:** Gestor (Campo → Qualidade) e Engenheiro de Campo (Mais → Qualidade), na obra
escolhida. Sem nenhum valor em reais. O Cliente não vê.

Abas no topo: **Pendências · FVS · Gemba Walk**, mais o botão **Relatório** (etapa 4). O módulo
carrega num pacote à parte, só quando é aberto.

**Aba Pendências (pronta)**
- Topo: quatro números com borda esquerda colorida (Total, Pendentes em vermelho, Em andamento em
  laranja, Resolvidos em verde; tocar filtra) e "Pendentes por responsável" (só o que está em aberto,
  maior primeiro, rola para o lado no celular; tocar filtra).
- Filtros: busca (texto, local, pavimento, empresa, nº), situação, responsável e prazo (Todos,
  Atrasados, Hoje, Esta semana = segunda a domingo).
- Grade de cartões (1 coluna no celular, 2 no tablet, 3 no computador): #nº e situação, foto grande,
  descrição em até 2 linhas, local, responsável e prazo. Selo **VENCIDO** quando o prazo passou e não
  está resolvida. Resolvida fica cinza e mais apagada, no fim da lista. Ordem: vencidas, depois pelo
  prazo.
- Nova pendência: botão redondo da câmera (celular) ou "Nova pendência" (computador). Campos: foto
  (abre a câmera), o que está errado*, local*, pavimento, empresa que corrige (cadastro de
  fornecedores ou "Equipe própria"), responsável* (com sugestões dos nomes já usados), data da
  vistoria* (nasce hoje), prazo* (nasce hoje + 7 dias; não pode ser antes da vistoria), observação.
  Vistoriado por = quem está logado.
- Detalhe (folha): dados, foto, botão do próximo passo ("Colocar em andamento", "Resolver"), foto da
  correção obrigatória para resolver, "Anotar com data e hora" e o histórico de observações. Só o
  gestor vê **Excluir**, com confirmação.
- Vazio: "Nenhuma pendência nesta obra" com o botão "Registrar a primeira pendência".
- Foto: por enquanto só a prévia local (some ao recarregar); passa a ser guardada com o banco.

**Aba FVS (pronta)**
- Topo: % conforme (OK ÷ (OK + NC) de todos os itens da obra), NCs abertas (toque abre a lista),
  vistorias concluídas e em andamento. Abaixo, três partes: **Vistorias · Não conformidades · Modelos**.
- Vistorias: lista com modelo, ambiente, data, inspetor, barra colorida, "X de Y itens verificados",
  NCs em aberto e % conforme. "Nova vistoria": modelo*, ambiente*, data* (nasce hoje) → abre o
  checklist.
- Checklist: barra fixa no topo ao rolar, itens numerados por grupo, botões **OK · NC · N.A.**. NC abre a
  folha "Não conformidade": fotos (várias, câmera), o problema*, solução proposta, severidade*,
  responsável* (sugere os nomes já usados). Item com NC mostra o código e fica travado. "Finalizar
  vistoria" só habilita sem item pendente (diz quantos faltam); concluída fica só para leitura.
- Não conformidades: filtro Em aberto · Fechadas · Todas; ordem: abertas, Alta primeiro, mais antigas
  primeiro. Detalhe com botões do próximo passo, Reprovar pede o motivo, e a linha do tempo com quem e
  quando. Aprovar/Reprovar só para o gestor (o campo vê "Aguardando o gestor...").
- Modelos: lista com código, categoria, versão e nº de itens. Gestor cria e edita (nome*, categoria*,
  grupos e itens; + Item, + Grupo, tirar); salvar sem mudar nada não cria versão. Engenheiro de campo só lê.
- Vazios: "Nenhuma vistoria de FVS nesta obra" (com "Fazer a primeira vistoria"), "Nenhuma não
  conformidade nesta obra", "Nenhum modelo de FVS".

**Aba Gemba Walk (pronta)**
- Botão "Nova observação" e o bloco "Onde a obra mais perde": um tipo por linha, com a cor dele, barra
  e número, do maior para o menor; tocar filtra o quadro (tocar de novo tira o filtro).
- Filtros: busca (local, texto, causa, ação, responsável, tipo), tipo de desperdício e prazo
  (Todos · Vencidos · Hoje · Esta semana · Sem prazo); "Mostrando X de Y" com "Limpar filtros".
- Quadro: três colunas com a contagem; no celular empilham. Em cada coluna, vencidas primeiro, depois
  pelo prazo, sem prazo por último. Cartão: foto (se tiver), local, o que foi visto (2 linhas), os
  tipos em etiquetas coloridas, responsável e prazo ("venceu 07/12" em vermelho), e a lista
  "Mover para". Resolvido fica apagado, com a foto cinza.
- Nova observação: local*, o que foi visto*, tipos* (botões que marcam vários), causa raiz, o que
  será feito, responsável* (sugere os nomes já usados), data* (nasce hoje), prazo (opcional, não pode
  ser antes da data), foto. Duplo clique cria uma só.
- Detalhe: tudo acima, quem observou, botões para as outras duas colunas; Excluir só para o gestor,
  com confirmação.
- Vazio: "Nenhuma observação de Gemba nesta obra", com "Registrar a primeira observação".

---

## Tela: Serviços da obra

**Quem acessa:** Gestor.
**Chega aqui por:** aba Medição da obra → "Serviços da obra".

| Campo | Tipo | Obrigatório | Observação |
|---|---|---|---|
| Item | texto | sim | ex.: "3.2" |
| Descrição | texto | sim | ex.: "Pintura acrílica em parede" |
| Unidade | texto | sim | m², m³, m, un, vb |
| Quantidade contratada | número | sim | maior que zero |
| Preço unitário | dinheiro | sim | |
| Total | dinheiro | — | calculado |
| Início previsto | data | não | |
| Fim previsto | data | não | não pode ser antes do início |

Rodapé: total dos serviços. Se diferente do valor do contrato: "A soma dos serviços (R$ X) é diferente
do valor do contrato (R$ Y)."

**Ações**
- **+ Serviço, Editar, Excluir** (excluir só se nunca foi medido).

**Estado vazio**
"Nenhum serviço cadastrado. Cadastre os itens do contrato para montar o cronograma e medir."

---

## Tela: Medição do mês

**Quem acessa:** Gestor.
**Chega aqui por:** aba Medição da obra → clicar num mês, ou "Nova medição".

**O que aparece**
Cabeçalho: obra, mês de referência (ex.: "Novembro/2026"), etiqueta de situação. Tabela, um serviço
por linha: item e descrição · unidade · qtd. contratada · acumulado anterior (medições aprovadas
anteriores) · **qtd. deste mês** (único campo digitável) · acumulado · % do serviço · valor deste mês.
Rodapé: **total do mês (R$)**, total acumulado (R$), % geral.

**Ações**
- **Nova medição:** cria a do próximo mês em Rascunho, com a qtd. deste mês **já sugerida**: % realizado
  do cronograma × quantidade contratada, menos o acumulado anterior (nunca abaixo de zero). Uma medição
  por obra por mês.
- **Salvar.**
- **Marcar como Enviada.**
- **Aprovar:** confirmação ("Depois de aprovada, a medição não pode mais ser alterada."), trava a tela.
- **Imprimir:** versão para impressão com obra, mês, tabela e totais.

**Regras**
- Acumulado acima do contratado: linha em vermelho com "Acima do contratado". Grava mesmo assim.

**Estado vazio**
"Esta obra ainda não tem serviços cadastrados. Cadastre os serviços para medir."

---

## Tela: Fornecedores

**Quem acessa:** Gestor.

| Campo | Tipo | Obrigatório |
|---|---|---|
| Nome | texto | sim |
| CNPJ ou CPF | texto | não |
| Telefone | texto | não |
| E-mail | texto | não |

Clicar num fornecedor mostra os pagamentos e notas dele.

**Estado vazio**
"Nenhum fornecedor cadastrado. Eles também podem ser criados direto no lançamento do pagamento."

---

## Tela: Usuários

**Quem acessa:** Gestor.

**O que aparece**
No topo, **Aguardando liberação** (contas Pendente) com o botão "Liberar". Abaixo, os ativos: nome,
e-mail, perfil, obras.

**Ações**
- **Liberar:** escolhe o perfil (Engenheiro de Campo ou Cliente) e as obras.
- **Editar:** muda perfil e obras.
- **Desativar:** tira o acesso sem apagar o que a pessoa lançou.

**Estado vazio**
"Nenhuma conta aguardando liberação."

---

## Tela: Minha obra (cliente)

**Quem acessa:** Cliente.

**O que aparece**
Escolha da obra se tiver mais de uma. Nome, situação, **% de avanço** em barra grande, início e
previsão de término, e as 12 fotos visíveis mais recentes com data. Nenhum valor, nenhum texto de diário.

**Ações**
- **Ver todas as fotos:** abre Fotos (galeria por data, mais recente primeiro, tela cheia ao tocar).

**Estado vazio**
"A obra ainda não tem fotos. Elas aparecem aqui conforme a obra avança."

---

## Tela: Meu perfil

**Quem acessa:** todos. Nome, e-mail, perfil (só leitura), Trocar senha, Sair.

---

## Textos do sistema

- Botões: Salvar, Cancelar, Novo, Editar, Excluir, Vincular, Aprovar, Imprimir, Sair.
- Confirmação de exclusão: "Excluir este registro? Isto não pode ser desfeito."
- Confirmação de aprovação: "Depois de aprovada, a medição não pode mais ser alterada. Aprovar?"
- Aviso de conta pendente: "Conta aguardando liberação do gestor. Assim que ele liberar, você verá as obras em que trabalha."
- Erro genérico: "Não foi possível salvar. Confira a conexão e tente de novo."
- Sem permissão: "Você não tem acesso a esta informação."

## Dados de exemplo

Tudo fictício. Nenhum nome, CNPJ ou valor de empresa real.

**Usuários:** Ricardo Alves (Gestor) · Josué Pereira (Engenheiro de Campo, obras 1 e 2) · Camila Duarte
(Engenheiro de Campo, obras 3 e 4) · Marta Lins, síndica (Cliente, obra 1) · Secretaria de Obras de
Vila Serena (Cliente, obras 2 e 3) · Paulo Nery (Pendente).

**Obras:**
1. Reforma Apto 302 — Ed. Jacarandá · Apartamento · Em andamento · contrato R$ 86.000,00 · 42%
2. Reforma da Praça das Mangueiras · Praça · Em andamento · contrato R$ 312.500,00 · 18%
3. Reforma EM Profª Lúcia Ramos · Escola · Em andamento · contrato R$ 540.000,00 · 65%
4. Quadra Poliesportiva Jardim do Sol · Quadra · Paralisada · contrato R$ 198.000,00 · 30%
5. Campo do Vila Nova · Campo · Concluída · contrato R$ 145.000,00 · 100%

**Fornecedores:** Depósito Pedra Branca (11.222.333/0001-01) · Tintas Arco-Íris (44.555.666/0001-02) ·
Locadora Sobe e Desce (77.888.999/0001-03) · Gesso Fino Acabamentos (22.333.444/0001-04) ·
Elétrica Faísca (55.666.777/0001-05).

**Pagamentos:**

| Data | Obra | Fornecedor | Valor | Forma | Categoria | Situação |
|---|---|---|---|---|---|---|
| 04/12/2026 | 1 | Tintas Arco-Íris | R$ 2.340,00 | PIX | Material | Sem nota |
| 03/12/2026 | 3 | Depósito Pedra Branca | R$ 8.900,00 | Boleto | Material | Conciliado |
| 02/12/2026 | 2 | Locadora Sobe e Desce | R$ 1.500,00 | PIX | Equipamento | Parcial (R$ 1.000,00 vinculados) |
| 28/11/2026 | 3 | Gesso Fino Acabamentos | R$ 4.200,00 | Transferência | Serviço terceirizado | Conciliado |
| 27/11/2026 | 2 | Depósito Pedra Branca | R$ 3.150,00 | Boleto | Material | Sem nota |
| 25/11/2026 | 1 | Elétrica Faísca | R$ 760,00 | PIX | Material | Conciliado |
| 22/11/2026 | 4 | Depósito Pedra Branca | R$ 1.980,00 | Boleto | Material | Sem nota |
| 20/11/2026 | 3 | — | R$ 1.200,00 | Dinheiro | Mão de obra | Dispensa nota ("diárias de servente pagas com recibo") |
| 14/11/2026 | 2 | Tintas Arco-Íris | R$ 5.600,00 | Boleto | Material | Conciliado |
| 10/11/2026 | 1 | Gesso Fino Acabamentos | R$ 2.800,00 | PIX | Serviço terceirizado | Sem nota |

**Notas fiscais:**

| Número | Emissão | Obra | Fornecedor | Valor | Situação |
|---|---|---|---|---|---|
| 10452 | 03/12/2026 | 3 | Depósito Pedra Branca | R$ 8.900,00 | Paga |
| 887 | 01/12/2026 | 2 | Locadora Sobe e Desce | R$ 1.000,00 | Paga |
| 2231 | 01/12/2026 | 1 | Tintas Arco-Íris | R$ 2.340,00 | Sem pagamento (sugestão para o pagamento de 04/12) |
| 559 | 28/11/2026 | 3 | Gesso Fino Acabamentos | R$ 4.200,00 | Paga |
| 10398 | 26/11/2026 | 2 | Depósito Pedra Branca | R$ 3.150,00 | Sem pagamento |
| 3120 | 25/11/2026 | 1 | Elétrica Faísca | R$ 760,00 | Paga |
| 2190 | 14/11/2026 | 2 | Tintas Arco-Íris | R$ 5.600,00 | Paga |
| 10501 | 05/12/2026 | 4 | Depósito Pedra Branca | R$ 2.400,00 | Sem pagamento |

**Diários:** obra 1, 05/12, Sol, 4 próprios + 2 terceiros, "Massa corrida na sala e cozinha", 3 fotos ·
obra 2, 05/12, Chuva, 6 + 0, "Demolição do piso antigo da área central", ocorrência "Chuva parou o
serviço às 14h", 2 fotos · obra 3, 04/12, Nublado, 8 + 5, "Troca do telhado do bloco B", 4 fotos
(1 escondida do cliente) · obra 1, 04/12, Sol, 4 + 0, "Gesso no teto da sala", 2 fotos · obra 3, 03/12,
Chuva forte, 0 + 0, ocorrência "Sem trabalho por causa da chuva". Obra 4 sem diário hoje.

**Equipamentos:** Betoneira 400 L · Próprio · obra 3 · Em uso · desde 10/10 ·
Andaime tubular (20 peças) · Locado (Locadora Sobe e Desce) · obra 2 · Em uso · devolver até 08/12 (amarelo) ·
Martelete rompedor · Locado (Locadora Sobe e Desce) · obra 2 · Parado · devolver até 01/12 (vermelho) ·
Compactador de solo · Próprio · obra 4 · Em manutenção · Escada extensível 7 m · Próprio · No depósito ·
Parado · Caçamba 5 m³ · Locado · obra 3 · Devolvido.

**Cronograma e semana (obra 3, contrato R$ 540.000,00):**
1.1 Demolição de piso · m² · 800 · R$ 18,00 · 01/09 a 30/09 · 100% ·
2.1 Troca de telhado · m² · 1.200 · R$ 145,00 · 15/09 a 15/12 · 70% (atrasado) ·
3.1 Pintura acrílica · m² · 4.500 · R$ 22,00 · 01/11 a 31/01 · 20% ·
4.1 Instalações elétricas · vb · 1 · R$ 98.000,00 · 01/10 a 20/12 · 80% ·
5.1 Esquadrias de alumínio · un · 60 · R$ 1.650,00 · 01/12 a 31/01 · 0% ·
6.1 Serviços gerais e limpeza · vb · 1 · R$ 59.600,00 · 01/09 a 31/01 · 50%.
Semana de 30/11 a 06/12: "Telhado bloco B — terminar madeiramento" (2.1, Concluída) · "Pintura salas
1 a 4" (3.1, Em andamento) · "Fiação do bloco A" (4.1, Não feita, motivo "material não chegou") ·
"Limpeza do pátio" (6.1, Planejada).
Medições da obra 3: Setembro/2026 Aprovada · Outubro/2026 Aprovada · Novembro/2026 Enviada ·
Dezembro/2026 Rascunho.

## Critérios de aceite

- [ ] O gestor entra no Painel do dia, com as obras com problema no topo (obra 4 sem diário, obra 2 com
      locação vencida, obra 3 com atividade não feita).
- [ ] O Painel mostra o efetivo de hoje por obra e o total, igual aos diários de hoje.
- [ ] Na Conciliação, clicar num pagamento põe no topo as notas do mesmo fornecedor, a de valor mais próximo primeiro.
- [ ] Vincular pagamento e nota de mesmo valor tira os dois da Conciliação sem recarregar a página.
- [ ] Vincular parte do valor deixa os dois "Parcial", mostrando quanto falta.
- [ ] Nota com fornecedor e número repetidos mostra o aviso e não grava.
- [ ] Trocar o filtro de obra troca **tudo** o que está na tela, sem sobrar nada da obra anterior.
- [ ] O engenheiro de campo lança o diário e tira foto só com o polegar, no celular.
- [ ] O engenheiro de campo **não vê nenhum valor em reais nem valor de contrato em tela nenhuma**
      (nem em equipamentos, nem no cronograma, nem nos menus).
- [ ] O engenheiro de campo só vê as obras dele; trocar de obra troca diário, semana e equipamentos inteiros.
- [ ] Mover um equipamento de obra faz ele sair de uma e aparecer na outra na hora.
- [ ] Atualizar o % realizado de um serviço muda o % de avanço da obra.
- [ ] Nova medição já vem com as quantidades sugeridas pelo cronograma.
- [ ] Aprovar uma medição trava a tela.
- [ ] O cliente vê só a obra dele, o % e as fotos visíveis; nenhum valor, diário ou cronograma.
- [ ] Esconder uma foto faz ela sumir da tela do cliente.
- [ ] Conta nova vê só o aviso de liberação até o gestor liberar.
- [ ] Todas as telas funcionam no celular sem rolagem horizontal da página (tabelas largas rolam dentro do próprio quadro).
- [ ] Cada lista tem estado vazio com texto próprio.

## A conta que vai chegar depois

- `[PENDENTE: "conciliação bancária" inclui conferir com o extrato do banco?]` — se sim, entra uma tela
  de extrato; hoje está na v2.
- `[PENDENTE: os engenheiros de campo e os clientes concordam em usar o sistema?]` — se o campo não
  lançar, Painel, Diário, Semana e Equipamentos ficam vazios.

## Decidir depois de usar

- Prazo para o engenheiro de campo corrigir o diário — por enquanto: 7 dias.
- Foto nasce visível ao cliente — por enquanto: sim, e o gestor esconde as que quiser.
- Locação "vencendo" — por enquanto: aviso a 3 dias da devolução.
- Categorias de pagamento — por enquanto: as cinco da lista.
