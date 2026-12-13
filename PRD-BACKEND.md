# PRD Backend — LQZ Engenharia

> Especificação dos dados e das permissões. Lido na etapa de criar o banco no Supabase.
> O SQL não está aqui: ele é escrito na hora de construir, a partir desta descrição.
> Fonte das decisões: `PLANO-DO-PROJETO.md`.

## Convenções

- Tabelas no plural, em minúsculo, sem acento, com underline: `notas_fiscais`.
- Colunas em minúsculo com underline: `data_pagamento`, `obra_id`.
- Toda tabela tem `id` (uuid) e `created_at` (timestamptz, automático).
- Chave estrangeira termina em `_id`.
- Campo de lista fechada vira CHECK, e o texto é **idêntico** ao da interface (com acento e maiúscula,
  como está na tabela "Listas fechadas" do `PRD-FRONTEND.md`).
- Datas como `date` ou `timestamptz`. Dinheiro como `numeric(14,2)`. Quantidades como `numeric(14,4)`.
  Percentuais como `numeric(5,2)` de 0 a 100.
- Foto e PDF vão para o Storage; o banco guarda só o caminho do arquivo.

---

## Unidade principal

**obra** — vai existir mais de uma: **sim** (12 ao mesmo tempo). Por isso:
- a tabela `obras` é a unidade;
- **toda** tabela que pertence a uma obra tem a coluna `obra_id`;
- a tabela `membros` diz quem trabalha em qual obra e com qual papel;
- o Gestor enxerga todas as obras pelo perfil, sem precisar estar em `membros`.

## A separação do dinheiro

O Engenheiro de Campo vê obras, serviços do cronograma e equipamentos, mas **não pode ver nenhum valor
nem contrato**. Como a permissão do banco vale por linha e não por coluna, todo valor que mora junto de
algo que ele enxerga fica numa **tabela separada, só do Gestor**:
- valor do contrato da obra → `obras_contratos` (não em `obras`);
- preço unitário do serviço → `servicos_precos` (não em `servicos`);
- valor de locação de equipamento → é um pagamento, em `pagamentos`.

---

## Tabela `profiles`

Liga o login à pessoa e guarda o perfil dela. É ela que manda nas permissões.

| Campo | Tipo | Obrigatório | Observação |
|---|---|---|---|
| id | uuid | sim | chave; é o próprio código do login (a mesma pessoa) |
| nome | text | sim | |
| email | text | sim | único |
| role | text | sim | CHECK: `Gestor`, `Engenheiro de Campo`, `Cliente`, `Pendente`. Padrão: `Pendente` |
| ativo | boolean | sim | padrão verdadeiro; falso = perdeu o acesso |
| created_at | timestamptz | sim | automático |

Criado automaticamente por um gatilho quando alguém se cadastra, com role `Pendente`.
**Regra:** ninguém muda o próprio `role`; só o Gestor muda o de outra pessoa.

---

## Tabela `obras`

Para que serve: cada obra que a empresa toca. É a unidade principal.

| Campo | Tipo | Obrigatório | Observação |
|---|---|---|---|
| id | uuid | sim | chave |
| nome | text | sim | |
| codigo | text | sim | código/apelido curto da obra, único (ex.: `APTO302`); aparece no seletor de obra |
| tipo | text | sim | CHECK: `Apartamento`, `Praça`, `Escola`, `Campo`, `Quadra`, `Outro` |
| situacao | text | sim | CHECK: `Em andamento`, `Paralisada`, `Concluída`. Padrão: `Em andamento` |
| contratante | text | sim | o cliente: nome de quem contratou (síndico, prefeitura…) |
| endereco | text | não | |
| data_inicio | date | não | |
| data_prevista_termino | date | não | a data-meta de entrega; não pode ser antes de `data_inicio` |
| percentual_avanco | numeric(5,2) | sim | padrão 0; **calculado pelo banco** (processo 2), ninguém digita |
| created_at | timestamptz | sim | automático |

**Relações:** tem um `obras_contratos`; tem vários `membros`, `pagamentos`, `notas_fiscais`,
`diarios`, `fotos`, `equipamentos`, `servicos`, `atividades`, `medicoes`.
**Índices úteis:** `situacao`.
**Regra de negócio:** obra com qualquer lançamento não pode ser apagada; vira `Concluída`.

---

## Tabela `obras_contratos`

Para que serve: o valor do contrato de cada obra, separado para o Engenheiro de Campo e o Cliente não verem.

| Campo | Tipo | Obrigatório | Observação |
|---|---|---|---|
| id | uuid | sim | chave |
| obra_id | uuid | sim | único (um por obra) |
| valor_contrato | numeric(14,2) | sim | maior ou igual a zero |
| observacao | text | não | ex.: "aditivo de prazo em 10/2026" |
| created_at | timestamptz | sim | automático |

**Relações:** pertence a uma obra.

---

## Tabela `membros`

Para que serve: quem trabalha em qual obra, e com qual papel.

| Campo | Tipo | Obrigatório | Observação |
|---|---|---|---|
| id | uuid | sim | chave |
| obra_id | uuid | sim | |
| profile_id | uuid | sim | |
| papel | text | sim | CHECK: `Engenheiro de Campo`, `Cliente` |
| created_at | timestamptz | sim | automático |

**Relações:** pertence a uma obra e a um profile.
**Regra:** a dupla (`obra_id`, `profile_id`) é única. O `papel` tem que ser igual ao `role` da pessoa.
**Índices úteis:** `profile_id` (é consultado em toda permissão).

---

## Tabela `fornecedores`

Para que serve: quem vende ou presta serviço para as obras.

| Campo | Tipo | Obrigatório | Observação |
|---|---|---|---|
| id | uuid | sim | chave |
| nome | text | sim | |
| documento | text | não | CNPJ ou CPF |
| telefone | text | não | |
| email | text | não | |
| created_at | timestamptz | sim | automático |

Não tem `obra_id`: o mesmo fornecedor atende várias obras. Só o Gestor acessa.

---

## Tabela `pagamentos`

Para que serve: cada pagamento feito, com o comprovante.

| Campo | Tipo | Obrigatório | Observação |
|---|---|---|---|
| id | uuid | sim | chave |
| obra_id | uuid | sim | |
| fornecedor_id | uuid | não | vazio só para mão de obra avulsa |
| data_pagamento | date | sim | |
| valor | numeric(14,2) | sim | maior que zero |
| forma | text | sim | CHECK: `PIX`, `Boleto`, `Transferência`, `Cartão`, `Dinheiro` |
| categoria | text | sim | CHECK: `Material`, `Mão de obra`, `Equipamento`, `Serviço terceirizado`, `Taxas e outros` |
| descricao | text | não | |
| comprovante_caminho | text | sim | caminho no Storage (bucket `comprovantes`) |
| situacao | text | sim | CHECK: `Sem nota`, `Parcial`, `Conciliado`, `Dispensa nota`. Padrão `Sem nota`; **calculado pelo banco** (processo 1), exceto `Dispensa nota` |
| valor_vinculado | numeric(14,2) | sim | padrão 0; calculado pelo banco |
| dispensa_motivo | text | não | obrigatório quando `situacao` = `Dispensa nota` |
| created_at | timestamptz | sim | automático |

**Relações:** pertence a uma obra e (opcionalmente) a um fornecedor; tem vários `pagamento_notas`.
**Índices úteis:** (`obra_id`, `data_pagamento`), `situacao`, `fornecedor_id`.
**Regra:** não pode virar `Dispensa nota` se já tiver vínculo; não pode ser apagado com vínculo.

---

## Tabela `notas_fiscais`

Para que serve: cada nota fiscal recebida, com o arquivo.

| Campo | Tipo | Obrigatório | Observação |
|---|---|---|---|
| id | uuid | sim | chave |
| obra_id | uuid | sim | |
| fornecedor_id | uuid | sim | |
| numero | text | sim | |
| data_emissao | date | sim | |
| valor | numeric(14,2) | sim | maior que zero |
| recebida_por | text | não | CHECK: `E-mail`, `WhatsApp`, `Em mãos` |
| arquivo_caminho | text | sim | caminho no Storage (bucket `notas`) |
| situacao | text | sim | CHECK: `Sem pagamento`, `Parcial`, `Paga`. Padrão `Sem pagamento`; **calculado pelo banco** |
| valor_vinculado | numeric(14,2) | sim | padrão 0; calculado pelo banco |
| created_at | timestamptz | sim | automático |

**Relações:** pertence a uma obra e a um fornecedor; tem vários `pagamento_notas`.
**Regra:** a dupla (`fornecedor_id`, `numero`) é única — a mesma nota não entra duas vezes.
**Índices úteis:** (`obra_id`, `data_emissao`), `situacao`, `fornecedor_id`.

---

## Tabela `pagamento_notas`

Para que serve: o vínculo entre um pagamento e uma nota (a conciliação). Um pagamento pode cobrir
várias notas, e uma nota pode ser paga em várias parcelas.

| Campo | Tipo | Obrigatório | Observação |
|---|---|---|---|
| id | uuid | sim | chave |
| obra_id | uuid | sim | a mesma do pagamento |
| pagamento_id | uuid | sim | |
| nota_id | uuid | sim | |
| valor | numeric(14,2) | sim | maior que zero |
| created_at | timestamptz | sim | automático |

**Regra:** a soma dos vínculos de um pagamento não passa do valor dele; a soma dos vínculos de uma nota
não passa do valor dela. Se passar, o vínculo é recusado inteiro.
**Índices úteis:** `pagamento_id`, `nota_id`.

---

## Tabela `diarios`

Para que serve: o diário de cada obra em cada dia.

| Campo | Tipo | Obrigatório | Observação |
|---|---|---|---|
| id | uuid | sim | chave |
| obra_id | uuid | sim | |
| data | date | sim | |
| autor_id | uuid | sim | quem lançou (profile) |
| clima | text | sim | CHECK: `Sol`, `Nublado`, `Chuva`, `Chuva forte` |
| efetivo_proprio | integer | sim | maior ou igual a zero |
| efetivo_terceiros | integer | sim | maior ou igual a zero |
| atividades | text | sim | |
| ocorrencias | text | não | |
| created_at | timestamptz | sim | automático |

**Regra:** a dupla (`obra_id`, `data`) é única — um diário por obra por dia.
**Índices úteis:** (`obra_id`, `data`).

---

## Tabela `fotos`

Para que serve: as fotos da obra, lançadas pelo diário.

| Campo | Tipo | Obrigatório | Observação |
|---|---|---|---|
| id | uuid | sim | chave |
| obra_id | uuid | sim | |
| diario_id | uuid | sim | |
| autor_id | uuid | sim | |
| caminho | text | sim | caminho no Storage (bucket `fotos`), começando pelo `obra_id` |
| legenda | text | não | |
| visivel_cliente | boolean | sim | padrão verdadeiro |
| created_at | timestamptz | sim | automático |

**Índices úteis:** (`obra_id`, `created_at`), `diario_id`.

---

## Tabela `equipamentos`

Para que serve: cada equipamento, próprio ou locado, e onde ele está agora.

| Campo | Tipo | Obrigatório | Observação |
|---|---|---|---|
| id | uuid | sim | chave |
| obra_id | uuid | não | vazio = "No depósito" |
| nome | text | sim | |
| codigo | text | não | código ou placa |
| origem | text | sim | CHECK: `Próprio`, `Locado` |
| fornecedor_id | uuid | não | a locadora; só para `Locado` |
| situacao | text | sim | CHECK: `Em uso`, `Parado`, `Em manutenção`, `Devolvido` |
| data_chegada | date | não | quando chegou na obra atual |
| devolver_ate | date | não | só para `Locado` |
| observacao | text | não | |
| created_at | timestamptz | sim | automático |

**Regra:** o Engenheiro de Campo só muda `obra_id` (entre as obras dele, ou vazio), `data_chegada` e
`situacao`. Qualquer outra coluna alterada por ele é recusada pelo banco. Ao mudar `obra_id`, a
`data_chegada` vira hoje.
**Índices úteis:** `obra_id`, `situacao`.

---

## Tabelas de Materiais (Fase 4, acrescentada em 07/12/2026)

Hoje só no mock (`src/lib/mockData.js`). Viram migration quando o banco entrar.
Só o Gestor lê e grava (o Engenheiro de Campo não vê: o pedido mostra fornecedor).

**`materiais`** — catálogo, compartilhado entre as obras (como `fornecedores`, sem `obra_id`):
`id`, `nome` (sim), `unidade` (sim), `categoria` (CHECK: `Grosso`, `Acabamento`, `Instalações`).

**`pedidos`** — um lote de material de uma obra:

| Campo | Tipo | Obrigatório | Observação |
|---|---|---|---|
| id | uuid | sim | chave |
| obra_id | uuid | sim | |
| material_id | uuid | sim | → `materiais` |
| quantidade | numeric | sim | > 0 |
| frente | text | sim | frente de serviço (ex.: Banheiro social) |
| prioridade | text | sim | CHECK: `Normal`, `Crítico` |
| situacao | text | sim | CHECK: `Solicitar`, `Em cotação`, `Comprado`, `No almoxarifado`, `Entregue na frente` |
| fornecedor_id | uuid | não | → `fornecedores`; obrigatório a partir de `Comprado` |
| previsao_entrega | date | não | obrigatório a partir de `Comprado` |
| qtd_bate_nf | boolean | não | conferência do recebimento |
| estado_ok | boolean | não | conferência do recebimento |
| avarias | text | não | |
| qtd_recebida | numeric | não | > 0; o que chegou de fato (é o que entra no estoque) |
| observacao_recebimento | text | não | observação livre da conferência |
| foto_nf_caminho | text | não | Storage, pasta da obra (entra com o banco) |
| created_at | timestamptz | sim | automático |

**`pedido_historico`** — cada mudança de coluna: `id`, `obra_id` (sim), `pedido_id` (sim),
`situacao` (mesmo CHECK), `data` (date, sim). Daqui saem os dias na coluna e o prazo até o almoxarifado.

**Regra:** o pedido só anda para a próxima coluna (`src/lib/materiais.js`, `motivoParaNaoMover`).
**`insumos`** — o material no estoque de uma obra: `id`, `obra_id` (sim), `material_id` (sim, → `materiais`),
`saldo_minimo` (numeric, sim, ≥ 0, padrão 0). Único por `(obra_id, material_id)`. **O saldo não é coluna:**
é a soma dos movimentos (Entrada soma, Saída subtrai), para nunca desencontrar.

**`movimentos`** — cada entrada ou saída: `id`, `obra_id` (sim), `insumo_id` (sim, → `insumos`),
`tipo` (CHECK: `Entrada`, `Saída`), `quantidade` (numeric, sim, > 0), `data` (date, sim),
`frente` (text), `origem` (CHECK: `Pedido`, `Manual`), `pedido_id` (→ `pedidos`, quando a origem é Pedido),
`observacao` (text), `created_at`.

**Regras do estoque** (`src/lib/estoque.js`): a baixa nunca deixa o saldo negativo (`motivoParaNaoBaixar`);
a saída da entrega é o menor entre o lote recebido e o saldo (`saidaNaEntrega`); crítico é saldo ≤ mínimo.
No banco, a trava do saldo negativo precisa existir também (função ou gatilho na gravação), porque duas
baixas ao mesmo tempo passariam pela checagem da tela.

**Índices úteis:** `pedidos(obra_id, situacao)`, `pedido_historico(pedido_id)`, `movimentos(insumo_id, data)`.

---

## Tabela `servicos`

Para que serve: os itens do contrato de cada obra. São o cronograma (com datas e % realizado) e a base
da medição. **Sem preço** — o preço está em `servicos_precos`.

| Campo | Tipo | Obrigatório | Observação |
|---|---|---|---|
| id | uuid | sim | chave |
| obra_id | uuid | sim | |
| item | text | sim | ex.: "3.2" |
| descricao | text | sim | |
| unidade | text | sim | ex.: m², m³, m, un, vb |
| quantidade | numeric(14,4) | sim | maior que zero |
| inicio_previsto | date | não | |
| fim_previsto | date | não | não pode ser antes de `inicio_previsto` |
| percentual_realizado | numeric(5,2) | sim | padrão 0; de 0 a 100 |
| created_at | timestamptz | sim | automático |

**Regra:** o Engenheiro de Campo só muda `percentual_realizado`, e só para mais; o Gestor muda tudo.
Mudar o percentual dispara o processo 2. Serviço já medido não pode ser apagado.
**Índices úteis:** (`obra_id`, `item`).

---

## Tabela `servicos_precos`

Para que serve: o preço unitário de cada serviço, separado para o Engenheiro de Campo não ver.

| Campo | Tipo | Obrigatório | Observação |
|---|---|---|---|
| id | uuid | sim | chave |
| obra_id | uuid | sim | a mesma do serviço |
| servico_id | uuid | sim | único (um preço por serviço) |
| preco_unitario | numeric(14,2) | sim | maior ou igual a zero |
| created_at | timestamptz | sim | automático |

Mudar o preço também dispara o processo 2 (o peso do serviço no avanço muda).

---

## Tabela `atividades`

Para que serve: o planejamento da semana de cada obra.

| Campo | Tipo | Obrigatório | Observação |
|---|---|---|---|
| id | uuid | sim | chave |
| obra_id | uuid | sim | |
| semana_inicio | date | sim | sempre uma segunda-feira |
| servico_id | uuid | não | serviço do cronograma ligado |
| descricao | text | sim | |
| responsavel | text | não | nome do encarregado ou equipe |
| dia_previsto | date | não | dentro da semana |
| situacao | text | sim | CHECK: `Planejada`, `Em andamento`, `Concluída`, `Não feita`. Padrão `Planejada` |
| motivo | text | não | obrigatório quando `situacao` = `Não feita` |
| autor_id | uuid | sim | quem criou |
| created_at | timestamptz | sim | automático |

**Índices úteis:** (`obra_id`, `semana_inicio`).

---

## Tabela `eap_atividades` (Planejamento, 07/12/2026)

Para que serve: a EAP de cada obra, a lista única que as quatro abas do Planejamento leem.

| Campo | Tipo | Obrigatório | Observação |
|---|---|---|---|
| id | uuid | sim | chave |
| obra_id | uuid | sim | |
| pai_id | uuid | não | outra atividade **da mesma obra**; vazio = primeiro nível; sem laço |
| ordem | int | sim | posição entre as irmãs; o código (1.2.1) sai daqui, não é guardado |
| titulo | text | sim | até 120 letras |
| inicio | date | sim | |
| fim | date | sim | não pode ser antes de `inicio` |
| percentual | numeric(5,2) | sim | padrão 0; de 0 a 100 |
| situacao | text | sim | CHECK: os mesmos de `atividades`. Padrão `Planejada` |
| motivo | text | não | obrigatório quando `situacao` = `Não feita` (causa raiz) |
| responsavel | text | não | |
| servico_id | uuid | não | serviço do contrato ligado (cronograma e medição) |
| arquivada | boolean | sim | padrão false; arquivar não apaga |
| created_at | timestamptz | sim | automático |

**Quem mexe:** Gestor e Engenheiro de Campo das obras dele (RLS por obra, como `atividades`).
**Índices úteis:** (`obra_id`, `pai_id`, `ordem`).

## Tabela `obras_calendario` (Planejamento, Longo prazo, 07/12/2026)

Para que serve: os dias de trabalho e os feriados próprios de cada obra. Sem linha = segunda a sexta,
sem feriados da obra. Os feriados nacionais são calculados pelo app, não guardados.

| Campo | Tipo | Obrigatório | Observação |
|---|---|---|---|
| id | uuid | sim | chave |
| obra_id | uuid | sim | **único**: uma linha por obra |
| dias | smallint[] | sim | 0 = domingo … 6 = sábado; pelo menos um; sem repetir |
| feriados | date[] | sim | padrão vazio; municipais, ponto da empresa |
| updated_at | timestamptz | sim | automático |

**Quem mexe:** Gestor e Engenheiro de Campo das obras dele (RLS por obra). `grant` só para
`authenticated` e `service_role`.

## Tabela `restricoes` (Planejamento, Médio prazo, 07/12/2026)

Para que serve: os impedimentos do Lookahead, cada um preso a uma atividade da EAP.

| Campo | Tipo | Obrigatório | Observação |
|---|---|---|---|
| id | uuid | sim | chave |
| obra_id | uuid | sim | |
| atividade_id | uuid | sim | atividade de `eap_atividades` **da mesma obra** |
| descricao | text | sim | até 160 letras |
| tipo | text | sim | CHECK: Material, Mão de Obra, Método, Equipamento, Projeto, Segurança, Logística |
| prazo | date | sim | até quando precisa estar resolvida |
| responsavel | text | sim | quem resolve |
| semana_inicio | date | sim | a segunda-feira da coluna; nova = semana da atividade, nunca antes da atual |
| resolvida | boolean | sim | padrão false |
| created_at | timestamptz | sim | automático |

**Quem mexe:** Gestor e Engenheiro de Campo das obras dele (RLS por obra). `grant` só para
`authenticated` e `service_role`. Excluir é só para lançamento errado; o normal é marcar como resolvida. **Índices úteis:** (`obra_id`, `semana_inicio`).

---

## Tabela `medicoes`

Para que serve: a medição de cada obra em cada mês.

| Campo | Tipo | Obrigatório | Observação |
|---|---|---|---|
| id | uuid | sim | chave |
| obra_id | uuid | sim | |
| mes_referencia | date | sim | sempre o dia 1 do mês |
| situacao | text | sim | CHECK: `Rascunho`, `Enviada`, `Aprovada`. Padrão `Rascunho` |
| aprovada_em | timestamptz | não | preenchido ao aprovar |
| created_at | timestamptz | sim | automático |

**Regra:** a dupla (`obra_id`, `mes_referencia`) é única. Medição `Aprovada` não pode ser alterada nem
apagada, nem os itens dela.

---

## Tabela `medicao_itens`

Para que serve: a quantidade medida de cada serviço numa medição.

| Campo | Tipo | Obrigatório | Observação |
|---|---|---|---|
| id | uuid | sim | chave |
| obra_id | uuid | sim | a mesma da medição |
| medicao_id | uuid | sim | |
| servico_id | uuid | sim | |
| quantidade_mes | numeric(14,4) | sim | maior ou igual a zero |
| preco_unitario | numeric(14,2) | sim | cópia do preço na data, para a medição aprovada não mudar se o preço mudar depois |
| created_at | timestamptz | sim | automático |

**Regra:** a dupla (`medicao_id`, `servico_id`) é única. O "acumulado anterior" de um serviço é a soma
de `quantidade_mes` das medições `Aprovada` de meses anteriores.

---

## Permissões

> **13/12/2026:** quem manda agora é `docs/permissoes/QUEM-PODE-O-QUE.md` (e `quadro.json`). Onde este
> texto diferir do quadro, vale o quadro; esta seção é reescrita a partir dele na Etapa 7.

Escrito em português. Vira RLS na hora de construir. "Membro da obra" = tem linha em `membros` para
aquela obra. Conta com `ativo` falso ou role `Pendente` não vê nada em tabela nenhuma.
Toda tabela leva GRANT só para `authenticated`, e nunca para quem não fez login.

### `profiles`
- **Ver:** cada um vê o próprio; o Gestor vê todos.
- **Criar:** só o gatilho de cadastro.
- **Editar:** cada um edita o próprio `nome`; só o Gestor edita `role` e `ativo` dos outros.
- **Apagar:** ninguém (desativa).
- **Sem login:** nada.

### `obras`
- **Ver:** Gestor todas; Engenheiro de Campo e Cliente só as em que são membros.
- **Criar / editar / apagar:** só o Gestor.
- **Sem login:** nada.

### `obras_contratos`, `fornecedores`, `pagamentos`, `notas_fiscais`, `pagamento_notas`, `servicos_precos`, `medicoes`, `medicao_itens`
- **Ver / criar / editar / apagar:** **só o Gestor.**
- Engenheiro de Campo e Cliente: nada.
- **Sem login:** nada.

### `membros`
- **Ver:** Gestor todas; cada pessoa vê as próprias linhas.
- **Criar / editar / apagar:** só o Gestor.

### `diarios`
- **Ver:** Gestor todos; Engenheiro de Campo os das obras em que é membro.
- **Criar:** Gestor; Engenheiro de Campo nas obras em que é membro (com `autor_id` = ele mesmo).
- **Editar:** Gestor sempre; Engenheiro de Campo só o próprio e só até 7 dias depois da `data`.
- **Apagar:** só o Gestor.
- **Cliente:** nada.

### `fotos`
- **Ver:** Gestor todas; Engenheiro de Campo as das obras dele; **Cliente só as com `visivel_cliente`
  verdadeiro das obras em que é membro.**
- **Criar:** Gestor; Engenheiro de Campo nas obras dele.
- **Editar:** só o Gestor (inclui `visivel_cliente` e legenda).
- **Apagar:** só o Gestor.

### `equipamentos`
- **Ver:** Gestor todos; Engenheiro de Campo os que estão nas obras dele.
- **Criar / apagar:** só o Gestor.
- **Editar:** Gestor tudo; Engenheiro de Campo só obra, data de chegada e situação (ver a regra da tabela).
- **Cliente:** nada.

### `servicos`
- **Ver:** Gestor todos; Engenheiro de Campo os das obras dele.
- **Criar / apagar:** só o Gestor.
- **Editar:** Gestor tudo; Engenheiro de Campo só `percentual_realizado`, e só para mais.
- **Cliente:** nada.

### `atividades`
- **Ver:** Gestor todas; Engenheiro de Campo as das obras dele.
- **Criar / editar:** Gestor; Engenheiro de Campo nas obras dele.
- **Apagar:** só o Gestor.
- **Cliente:** nada.

### Qualidade: `pendencias`, `fvs_vistorias`, `nao_conformidades`, `gemba_observacoes` (acrescentado em 10/12/2026)
- **Ver:** Gestor todas; Engenheiro de Campo as das obras dele.
- **Criar / editar:** Gestor; Engenheiro de Campo nas obras dele.
- **Apagar:** **só o Gestor.** Hoje a tela só esconde o botão de excluir do Engenheiro de Campo, e a
  camada de dados não confere o perfil: a política de DELETE é a única tranca. Nunca uma política
  `for all` para membro da obra. O teste de permissões precisa ter o item "Engenheiro de Campo tenta
  excluir uma pendência e uma observação do Gemba: o banco recusa".
- **Cliente:** nada.
- `fvs_modelos` (cadastro compartilhado, sem `obra_id`): ver Gestor e Engenheiro de Campo; criar e
  editar **só o Gestor**.
- Nomes das tabelas e colunas: a decidir na migration da Qualidade; a forma dos dados está no mock
  (`mockPendencias`, `mockModelosFvs`, `mockVistoriasFvs`, `mockNaoConformidades`, `mockObservacoesGemba`).

### Arquivos (Storage)
- **Buckets privados**, nenhum público.
- `comprovantes` e `notas`: só o Gestor lê e grava.
- `fotos`: grava quem pode criar a foto daquela obra (a pasta começa pelo `obra_id`); lê quem pode ver
  a linha correspondente em `fotos` (o Cliente, só as visíveis).

---

## Fluxo de cadastro e liberação

1. A pessoa cria a conta com nome, e-mail e senha.
2. O gatilho cria o `profiles` com role `Pendente`. Ela não vê dado nenhum.
3. O Gestor, em Usuários, escolhe o role (`Engenheiro de Campo` ou `Cliente`) e cria as linhas em
   `membros` para as obras dela.
4. O primeiro Gestor é promovido à mão, uma única vez, na criação do banco.

## Processos automáticos

### 1. Situação da conciliação
- **Gatilho:** criar ou apagar uma linha em `pagamento_notas`.
- **Passos:** 1. recalcula `valor_vinculado` do pagamento e da nota. 2. pagamento: 0 → `Sem nota`;
  menor que o valor → `Parcial`; igual → `Conciliado`. Nota: 0 → `Sem pagamento`; menor → `Parcial`;
  igual → `Paga`.
- **Resultado:** situações e contadores certos na hora.
- **Se falhar:** a operação inteira é desfeita (o vínculo não fica gravado pela metade) e a tela mostra
  "Não foi possível vincular. Tente de novo."

### 2. % de avanço da obra
- **Gatilho:** mudar `percentual_realizado` em `servicos`, ou o preço em `servicos_precos`, ou criar e
  apagar serviço.
- **Passos:** 1. para cada serviço da obra: peso = quantidade × preço unitário. 2. avanço = soma de
  (peso × % realizado) ÷ soma dos pesos. Sem preços, o avanço é a média simples dos percentuais.
- **Resultado:** `obras.percentual_avanco` atualizado. O cálculo roda dentro do banco com permissão
  própria, então ninguém precisa ver os preços para ele funcionar.
- **Se falhar:** a mudança do percentual é desfeita e a tela mostra o aviso para tentar de novo.

## Arquivos

- Buckets `comprovantes`, `notas` e `fotos`, privados. Caminho: `<obra_id>/<ano-mes>/<id-do-registro>.<ext>`.
- Imagem comprimida no navegador antes de subir (máx. 1200 px, qualidade 0.8). PDF e XML sobem como estão.
- Tamanho máximo por arquivo: 10 MB.
- O banco guarda só o caminho.

## Critérios de aceite

- [ ] Usuário recém-cadastrado (Pendente) não enxerga nenhum dado em tabela nenhuma até ser liberado.
- [ ] Logado como Engenheiro de Campo, uma consulta direta a `pagamentos`, `notas_fiscais`,
      `obras_contratos`, `servicos_precos`, `medicoes` e `fornecedores` devolve **zero linhas**.
- [ ] Logado como Engenheiro de Campo da obra 1, uma consulta direta a `diarios`, `equipamentos`,
      `servicos` e `atividades` **não devolve nenhuma linha da obra 3** (testado, não presumido).
- [ ] O Engenheiro de Campo não consegue mudar a descrição nem a quantidade de um serviço, só o percentual, e só para mais.
- [ ] O Engenheiro de Campo não consegue editar um diário de mais de 7 dias, nem o de outra pessoa.
- [ ] Ninguém além do Gestor consegue apagar registro nenhum.
- [ ] O Cliente da obra 1 vê só a obra 1 e só as fotos com `visivel_cliente` verdadeiro; consulta direta a `diarios` devolve zero linhas.
- [ ] Cadastrar a mesma nota (fornecedor + número) duas vezes é recusado.
- [ ] Vincular mais do que o valor do pagamento ou da nota é recusado.
- [ ] Medição `Aprovada` recusa qualquer alteração nela e nos itens.
- [ ] Mudar o percentual de um serviço muda o `percentual_avanco` da obra.
- [ ] Ninguém muda o próprio role.
- [ ] Os valores de todas as listas fechadas do banco são idênticos aos do `PRD-FRONTEND.md`.
- [ ] Todo campo obrigatório recusa cadastro vazio.
- [ ] Nenhuma tabela é liberada para quem não fez login.

## A conta que vai chegar depois

- `[PENDENTE: "conciliação bancária" inclui conferir com o extrato do banco?]` — se sim, entra uma
  tabela `extrato_lancamentos` e o vínculo extrato ↔ pagamento; hoje está na v2.
- `[PENDENTE: volume real de fotos]` — define quando o Supabase passa para o plano pago (~US$ 25/mês).

## Decidir depois de usar

- Prazo de edição do diário pelo Engenheiro de Campo — por enquanto: 7 dias.
- `visivel_cliente` padrão — por enquanto: verdadeiro.
- Histórico de por onde cada equipamento passou — por enquanto: só onde está agora (v2).
