# Quem pode o quê: LQZ Engenharia

Última atualização: 13/12/2026 · Decidido por: Rômulo

Este quadro manda nas permissões do app. A cópia para máquina é `docs/permissoes/quadro.json`
(uma entrada por ação, chave `assunto.acao`, e a lista de módulos). Substitui a "Matriz de permissões" do
`PLANO-DO-PROJETO.md` e a seção "Permissões" do `PRD-BACKEND.md` naquilo em que forem diferentes.

## 1. Os papéis

| Papel (valor gravado) | Quem é | Vê quais obras | Tela |
|---|---|---|---|
| Admin mestre (`admin_master`) | Rômulo: tudo, inclusive a Equipe | **todas** | a de gestão, com todos os módulos |
| Gerente (`gerente`) | toca as obras no lugar do dono: aprova medição e contrato, fecha NC, vê relatórios | **todas** | a de gestão, com os módulos ligados para ele (todos, por padrão) |
| Usuário (`usuario`) | o dia a dia do canteiro: lança e edita, não apaga nem aprova | as liberadas para ele (`membros`) | a mesma, só com os módulos ligados para ele |
| Cliente (`cliente`) | dono da obra: síndico, prefeitura, contratante | só a(s) obra(s) dele (`membros`) | própria: Minha obra e Fotos |

- Os valores gravados são idênticos ao CHECK de `profiles.role` e a `PAPEIS` em `src/lib/situacoes.js`.
- **Situação da conta** (`profiles.status`), para qualquer papel: **pendente** (conta nova; vê só "Aguardando
  aprovação do administrador"), **ativo** e **bloqueado** (vê só "Conta bloqueada"; o que lançou continua no
  app, com o nome dele). Pendente e bloqueado não leem nem gravam nada no banco.

Regras que valem para todo o app:
- A primeira conta criada vira Admin mestre ativo. Toda conta seguinte nasce Usuário pendente.
- **O cadastro pelo app fica aberto** (decisão de 13/12/2026): qualquer pessoa com o endereço cria conta,
  que nasce pendente e não vê nada até o Admin mestre aprovar em Equipe. Rever antes de pôr o app no ar.
- Ninguém muda o próprio papel, a própria situação nem os próprios módulos. O banco recusa (gatilho em
  `profiles`), não só a tela.
- Saiu da equipe é bloqueado, não excluído. **Nenhuma conta se apaga.**

## 2. As três perguntas de cada célula

1. **O papel:** o que a pessoa pode fazer (o quadro da seção 4).
2. **O módulo:** se o módulo daquela ação está ligado para ela (seção 5). Desligado, a pessoa não vê o menu,
   a tela nem os botões.
3. **As obras:** em quais. "pode" quer dizer "nas obras liberadas para ela". Admin mestre e Gerente veem todas.

## 3. Os valores de uma célula

| Na célula | Quer dizer | O que exige do banco |
|---|---|---|
| pode | pode, em toda linha das obras dele | nada além da obra |
| só os dele | só no que ele mesmo criou (ou, em Equipe e Meu perfil, só a própria linha) | a tabela guarda quem criou (`autor_id`), e ninguém troca o dono depois |
| só da equipe dele | só no que é das pessoas abaixo dele | não usado neste app |
| só ver | lê, não mexe | nada |
| · | não pode, e não vê o botão | nada |
| ninguém | nem o Admin mestre: o banco escreve sozinho | um gatilho ou uma função do banco |

A condição da ação ("só sem vínculo", "só em Rascunho") está na coluna Ação.

## 4. O quadro

★ = dinheiro ou dado pessoal de terceiro, decidido pelo Rômulo item por item.

| Assunto | Ação | Admin mestre | Gerente | Usuário | Cliente |
|---|---|---|---|---|---|
| Obra | Ver · só as obras liberadas (Admin mestre e Gerente veem todas) | pode | pode | pode | pode |
| Obra | Criar | pode | pode | · | · |
| Obra | Editar dados | pode | pode | · | · |
| Obra | Apagar · só a obra vazia, sem nada lançado (com lançamento vira Concluída) | pode | pode | · | · |
| Obra | Mudar situação (Paralisada, Concluída) | pode | pode | · | · |
| Obra | % de avanço · o banco calcula | ninguém | ninguém | ninguém | ninguém |
| ★ Valor do contrato da obra | Ver | pode | pode | pode | · |
| ★ Valor do contrato da obra | Criar, editar | pode | pode | · | · |
| Equipe da obra | Ver · em quais obras a própria pessoa está | pode | pode | só os dele | só os dele |
| Equipe da obra | Pôr e tirar pessoa da obra | pode | · | · | · |
| Usuários | Ver a lista de contas | pode | · | · | · |
| ★ Usuários | Ver e-mail de outra pessoa | pode | · | · | · |
| Usuários | Liberar, mudar perfil, bloquear · nunca o próprio | pode | · | · | · |
| Usuários | Criar conta · cada pessoa se cadastra em "Criar conta" e nasce pendente; aqui é aprovar | pode | · | · | · |
| Usuários | Apagar · ninguém apaga, bloqueia | · | · | · | · |
| Meu perfil | Ver e editar o próprio nome e a senha | só os dele | só os dele | só os dele | só os dele |
| ★ Fornecedores | Ver ficha completa (CNPJ, telefone, e-mail) | pode | pode | pode | · |
| Fornecedores | Ver só o nome · na Qualidade | pode | pode | pode | · |
| Fornecedores | Criar, editar | pode | pode | pode | · |
| Fornecedores | Apagar · só sem nada ligado | pode | pode | · | · |
| ★ Pagamentos | Ver | pode | pode | pode | · |
| Pagamentos | Criar, editar | pode | pode | pode | · |
| Pagamentos | Apagar · só sem vínculo | pode | pode | · | · |
| Pagamentos | Marcar "Dispensa nota" · só sem vínculo | pode | pode | · | · |
| ★ Notas fiscais | Ver | pode | pode | pode | · |
| Notas fiscais | Criar, editar | pode | pode | pode | · |
| Notas fiscais | Apagar · só sem vínculo | pode | pode | · | · |
| Conciliação | Ver | pode | pode | pode | · |
| Conciliação | Vincular, desfazer vínculo | pode | pode | pode | · |
| Conciliação | Situação e valor vinculado · o banco calcula | ninguém | ninguém | ninguém | ninguém |
| Diário | Ver | pode | pode | pode | · |
| Diário | Criar · um por obra por dia | pode | pode | pode | · |
| Diário | Editar · Usuário só o próprio e só até 7 dias depois do dia | pode | pode | só os dele | · |
| Diário | Apagar | pode | pode | · | · |
| Fotos | Ver · Cliente só as liberadas a ele | pode | pode | pode | pode |
| Fotos | Criar · nasce escondida do cliente | pode | pode | pode | · |
| Fotos | Editar legenda | pode | pode | pode | · |
| Fotos | Liberar ou esconder para o cliente | pode | pode | · | · |
| Fotos | Apagar | pode | pode | · | · |
| Equipamentos | Ver | pode | pode | pode | · |
| ★ Equipamentos | Ver a locadora | pode | pode | pode | · |
| Equipamentos | Cadastrar, editar dados | pode | pode | pode | · |
| Equipamentos | Mover de obra, mudar situação | pode | pode | pode | · |
| Equipamentos | Apagar | pode | pode | · | · |
| Serviços (cronograma) | Ver · quantidades sem preço | pode | pode | pode | · |
| Serviços (cronograma) | Criar, editar | pode | pode | · | · |
| Serviços (cronograma) | Atualizar % realizado · só para mais | pode | pode | pode | · |
| Serviços (cronograma) | Apagar · só se nunca foi medido | pode | pode | · | · |
| ★ Preço dos serviços | Ver, criar, editar | pode | pode | pode | · |
| ★ Preço dos serviços | Ver, criar, editar (criar) | pode | pode | · | · |
| Planejamento (EAP, calendário, restrições, semana) | Ver | pode | pode | pode | · |
| Planejamento (EAP, calendário, restrições, semana) | Criar, editar | pode | pode | pode | · |
| Planejamento (EAP, calendário, restrições, semana) | Marcar feito / não feito · com motivo | pode | pode | pode | · |
| Planejamento (EAP, calendário, restrições, semana) | Arquivar atividade da EAP | pode | pode | pode | · |
| Planejamento (EAP, calendário, restrições, semana) | Apagar · só lançamento errado | pode | pode | · | · |
| ★ Medição do cliente | Ver | pode | pode | pode | · |
| Medição do cliente | Criar; editar · só em Rascunho | pode | pode | · | · |
| Medição do cliente | Enviar, aprovar | pode | pode | · | · |
| Medição do cliente | Mexer depois de Aprovada · ninguém reabre | · | · | · | · |
| Medição do cliente | Apagar · só em Rascunho | pode | pode | · | · |
| ★ Empreiteiros (contratos e boletins) | Ver | pode | pode | pode | · |
| Empreiteiros (contratos e boletins) | Criar; editar · só em Elaboração | pode | pode | · | · |
| Empreiteiros (contratos e boletins) | Enviar, aprovar, concluir | pode | pode | · | · |
| Empreiteiros (contratos e boletins) | Lançar boletim | pode | pode | · | · |
| Empreiteiros (contratos e boletins) | Apagar · só sem boletim | pode | pode | · | · |
| Materiais: pedidos | Ver | pode | pode | pode | · |
| Materiais: pedidos | Criar, mover de coluna, conferir recebimento | pode | pode | pode | · |
| Materiais: pedidos | Apagar | pode | pode | · | · |
| Catálogo de materiais | Ver, criar, editar | pode | pode | pode | · |
| Catálogo de materiais | Apagar · só sem uso | pode | pode | · | · |
| Estoque | Ver saldo e histórico | pode | pode | pode | · |
| Estoque | Baixa manual, saldo mínimo | pode | pode | pode | · |
| Estoque | Entrada e saída automáticas | ninguém | ninguém | ninguém | ninguém |
| Estoque | Editar ou apagar movimento | · | · | · | · |
| Pendências | Ver, criar, mover, anotar | pode | pode | pode | · |
| Pendências | Resolver · exige foto da correção | pode | pode | pode | · |
| Pendências | Apagar | pode | pode | · | · |
| Modelos de FVS | Ver | pode | pode | pode | · |
| Modelos de FVS | Criar, editar · editar cria versão nova | pode | pode | pode | · |
| Modelos de FVS | Apagar · só sem vistoria feita | pode | pode | · | · |
| Vistorias FVS | Ver, criar, responder, finalizar | pode | pode | pode | · |
| Vistorias FVS | Mexer depois de concluída | · | · | · | · |
| Vistorias FVS | Apagar · só em andamento | pode | pode | · | · |
| Não conformidades | Ver, abrir, encaminhar, marcar corrigida | pode | pode | pode | · |
| Não conformidades | Aprovar (fechar) e reprovar | pode | pode | · | · |
| Não conformidades | Apagar · nunca, fecha-se | · | · | · | · |
| Gemba Walk | Ver, criar, mover | pode | pode | pode | · |
| Gemba Walk | Apagar | pode | pode | · | · |
| Painel do dia | Ver · Usuário só as obras dele, sem os contadores da conciliação | pode | pode | pode | · |
| Comparativo das obras | Ver | pode | pode | pode | · |
| ★ Relatórios | Ver · mostram custo em R$ | pode | pode | pode | · |
| Histórico de mudanças | Ver | pode | pode | · | · |
| Histórico de mudanças | Criar, editar, apagar · só o banco escreve | ninguém | ninguém | ninguém | ninguém |

Pendente e conta bloqueada: nada, em linha nenhuma. Quem não fez login: nada.

## 5. Os módulos

O Admin mestre liga e desliga cada módulo por pessoa, na tela **Equipe**. Sem escolha gravada, vale o padrão:

| Módulo | Dinheiro | Padrão do Gerente | Padrão do Usuário |
|---|---|---|---|
| Painel do dia |  | ligado | ligado |
| Conciliação | sim | ligado | desligado |
| Obras (contrato, serviços, medição) | sim | ligado | desligado |
| Comparativo | sim | ligado | desligado |
| Relatórios | sim | ligado | desligado |
| Diário e fotos |  | ligado | ligado |
| Planejamento |  | ligado | ligado |
| Equipamentos |  | ligado | ligado |
| Materiais |  | ligado | ligado |
| Qualidade |  | ligado | ligado |
| Pagamentos | sim | ligado | desligado |
| Notas fiscais | sim | ligado | desligado |
| Empreiteiros | sim | ligado | desligado |
| Fornecedores |  | ligado | ligado |

- **Admin mestre:** todos, sempre (não se desligam), e mais a **Equipe**.
- **Meu perfil:** todo mundo.
- **Cliente:** não usa módulos; vê Minha obra, Fotos e Meu perfil.

## 6. As perguntas que pegam (respostas de 13/12/2026)

Dinheiro e dado de terceiro
- [x] **Quem vê valor (R$)?** Admin mestre e Gerente. O Usuário só nos módulos de dinheiro que o Admin mestre
  ligar para ele (decisão de 13/12/2026: "o admin decide"). O Cliente nunca.
- [x] **Quantidades do cronograma sem preço:** o Usuário vê.
- [x] **Dado de terceiro:** o e-mail de outros usuários, só o Admin mestre. **Fornecedor: o Usuário vê a
  ficha completa (CNPJ, telefone, e-mail) e cadastra, edita e apaga** (decisão de 13/12/2026, que muda a
  resposta inicial "só a gestão").
- [x] **O Cliente vê diário ou cronograma?** Não. Só o % de avanço e as fotos liberadas.
- [x] **Foto:** nasce **escondida** do cliente; só Admin mestre e Gerente liberam. O Usuário edita só a legenda.
- [x] **Materiais:** o Usuário **vê e mexe** (pedidos, catálogo, estoque). Nenhuma dessas telas
  mostra R$.
- [x] **Rascunho só do autor:** não existe. O diário vale ao salvar.

Apagar
- [x] Apagar de vez só o que não tem nada ligado; o banco recusa e a tela diz o que está ligado. Nada sai em
  cascata. Usuário nunca se apaga (bloqueia). Obra com lançamento vira Concluída; só a obra vazia se apaga.
- [x] O que outro módulo usa só sai sem nada ligado. Quem pode apagar está no quadro.
- [x] Foto e anexo saem junto quando o registro pode ser apagado; senão, travam.

Assinar e travar
- [x] **Nada se assina na v1.** As travas fazem o papel: diário fecha para o Usuário 7 dias depois do dia,
  medição Aprovada trava, vistoria FVS Concluída trava.
- [x] **Medição Aprovada:** ninguém reabre. Correção entra no mês seguinte.
- [x] O que nasce depois do travado entra como registro novo, sem mexer no travado.

Quem dá poder a quem
- [x] Só o Admin mestre aprova conta, muda papel, bloqueia, liga módulos e põe pessoa em obra (tela Equipe).
  Ninguém muda o próprio papel, situação ou módulos: o banco recusa.
- [x] "Só os dele" (diário): `diarios.autor_id` já existe. O que nasceu sem dono só Admin mestre e Gerente alcançam.

Obra
- [x] Admin mestre e Gerente veem todas as obras.
- [x] Obra Concluída continua visível para quem já via, só para leitura.
- [x] Admin mestre e Gerente abrem obra nova, pelo próprio app.

Histórico
- [x] Haverá histórico de mudanças simples (quem, o quê, quando) para pagamentos, notas, medição e diário.
  Só o banco escreve; ninguém apaga, nem o Admin mestre.

Telas
- [x] Botão que a pessoa não pode usar não aparece; o menu mostra só os módulos ligados (seção 5). Abrir uma
  tela de módulo desligado volta para o início.
- [x] A barreira é o banco (RLS), não a tela.

## 7. Como o quadro vira app

1. `docs/permissoes/quadro.json`: o quadro inteiro, uma entrada por ação (`assunto.acao`), com o valor de
   cada papel, e a lista de módulos (`modulos`).
2. Um lugar só no código: `src/lib/permissoes.js`. Toda tela pergunta `pode('diario.apagar', perfil, dono)`;
   nenhuma tela decide sozinha por perfil.
3. Um teste em `tests/` confere o código contra o JSON, linha por linha, dentro do `npm run check`.
4. O menu e as telas perguntam `moduloVisivel(perfil, modulo)`, no mesmo arquivo.
5. A barreira é o banco (RLS): uma política por ação, com a lista dos perfis que podem, nenhuma
   `using (true)`.
6. Um teste de permissões no banco: cada perfil tenta cada ação na obra dele e numa obra de outra pessoa.
7. Antes de abrir para gente de verdade, o teste do estranho: alguém usa o app como cada perfil e tenta o que
   não devia.

## 8. Mudar depois

Mudar uma permissão é mudar, de uma vez: este quadro, o JSON, o `src/lib/permissoes.js`, a regra do banco e
o teste de permissões. E uma linha aqui embaixo com a data, quem decidiu e por quê.

- 13/12/2026 · Rômulo · Primeira versão do quadro. Em relação ao plano: o Engenheiro de Campo passa a
  ver e mexer em Materiais, Fornecedores (ficha completa), Painel do dia (sem conciliação) e Equipamentos
  (inclusive cadastrar e apagar); passa a apagar diário, foto, planejamento, vistoria em andamento e modelos
  de FVS; passa a criar e editar modelos de FVS e aprovar/reprovar não conformidades. A foto passa a nascer
  escondida do cliente. Nenhuma conta se apaga.
- 13/12/2026 · Rômulo · Troca para o modelo de papéis do curso: Gestor vira **Admin mestre** e **Gerente**,
  Engenheiro de Campo vira **Usuário**, Cliente continua. Entram as situações pendente/ativo/bloqueado e os
  módulos por pessoa (o Admin mestre liga e desliga). Por regra: o Gerente tem tudo do antigo Gestor menos a
  Equipe; o Usuário tem o que o Campo tinha, menos **apagar** e **aprovar/reprovar** (NC, nota dispensada,
  foto para o cliente), e ganha ver e lançar nos módulos de dinheiro quando o admin ligar, sem aprovar nem mexer
  em valor de contrato e medição. O Cliente continua com tela própria. Muda a regra "o Campo nunca vê R$".
- 13/12/2026 · Rômulo · O cadastro pelo app fica **aberto** (era "só o admin cria conta, pelo painel"): a conta
  nasce pendente e o Admin mestre aprova. Rever antes de pôr o app no ar.

## Em aberto

- [PENDENTE] **Equipamentos:** as cinco linhas ficaram sem a marca de confirmado na página. Estão gravadas
  como o Rômulo deixou (o Usuário vê, cadastra, edita e move; apagar saiu em 13/12, e vê a locadora); confirmar.
- [PENDENTE] **Diário:** o Usuário edita só o que ele mesmo lançou e não apaga (desde 13/12, Usuário não apaga
  nada). Confirmar.
- [PENDENTE] **Cadastros compartilhados:** fornecedores, catálogo de materiais e modelos de FVS valem para
  **todas** as obras. Um Usuário que edita ou apaga um deles muda o que as outras obras veem.
  Foi decidido assim; confirmar depois de usar.
- [DESCOBRIR NO USO] Se o prazo de 7 dias para o Usuário corrigir o diário está bom.
- [DESCOBRIR NO USO] Quantas obras cada Usuário toca.
