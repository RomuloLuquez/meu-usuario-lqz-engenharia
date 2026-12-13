# Quem pode o quê: LQZ Engenharia

Última atualização: 13/12/2026 · Decidido por: Rômulo

Este quadro manda nas permissões do app. A cópia para máquina é `docs/permissoes/quadro.json`
(uma entrada por ação, chave `assunto.acao`). Substitui a "Matriz de permissões" do
`PLANO-DO-PROJETO.md` e a seção "Permissões" do `PRD-BACKEND.md` naquilo em que forem diferentes.

## 1. Os perfis

| Perfil (valor gravado) | No modelo do curso | Quem é | Quantas pessoas hoje | Usa mais no | Vê quais obras |
|---|---|---|---|---|---|
| Gestor | admin_master | Rômulo: dinheiro, contratos, medição e contas | 1 | computador | **todas**, porque toca as 12 |
| Engenheiro de Campo | usuario | o dia a dia do canteiro | 6 | celular | as obras liberadas para ele (`membros`) |
| Cliente | (perfil a mais) | dono da obra: síndico, prefeitura, contratante | 30 | celular | só a(s) obra(s) dele (`membros`) |

- Os nomes gravados continuam os do app (`Gestor`, `Engenheiro de Campo`, `Cliente`, `Pendente`), idênticos
  ao CHECK de `profiles.role` e a `src/lib/situacoes.js`.
- **Sem perfil `gerente`:** ninguém fica entre o Gestor e o campo.
- **Cliente** existe porque o plano pede alguém de fora que só acompanha a obra dele.

Situações, que valem para qualquer perfil: **Pendente** (`role = 'Pendente'`: conta nova, não vê nada até o
Gestor liberar), **ativo** e **bloqueado** (`ativo = false`: perde o acesso; o que lançou continua no app,
com o nome dele).

Regras que valem para todo o app:
- Ninguém escolhe o próprio perfil. Conta nova nasce Pendente, ou é criada pelo Gestor no painel de admin.
- Saiu da equipe é bloqueado, não excluído. **Nenhuma conta se apaga** (decisão de 13/12/2026).
- Depois do painel de admin, o cadastro público fica fechado: quem cria o login é o Gestor.
- Ninguém muda o próprio perfil, a própria situação nem as próprias obras, e o app nunca fica sem um
  Gestor ativo.

## 2. As duas perguntas de cada célula

1. **O perfil:** o que a pessoa pode fazer.
2. **As obras:** em quais. "pode" quer dizer "nas obras liberadas para ela". Quem não está liberado numa
   obra não vê nada dela.

**Quem vê todas as obras:** só o Gestor, porque toca as 12. O app não liga e desliga módulos por pessoa.

## 3. Os valores de uma célula

| Na célula | Quer dizer | O que exige do banco |
|---|---|---|
| pode | pode, em toda linha das obras dele | nada além da obra |
| só os dele | só no que ele mesmo criou (ou, em Equipe e Meu perfil, só a própria linha) | a tabela guarda quem criou (`autor_id`), e ninguém troca o dono depois |
| só da equipe dele | só no que é das pessoas abaixo dele | não usado neste app |
| só ver | lê, não mexe | nada |
| · | não pode, e não vê o botão | nada |
| ninguém | nem o Gestor: o banco escreve sozinho | um gatilho ou uma função do banco |

A condição da ação ("só sem vínculo", "só em Rascunho") está na coluna Ação.

## 4. O quadro

★ = dinheiro ou dado pessoal de terceiro, decidido pelo Rômulo item por item.

| Assunto | Ação | Gestor | Engenheiro de Campo | Cliente |
|---|---|---|---|---|
| Obra | Ver · só as obras liberadas (o Gestor vê todas) | pode | pode | pode |
| Obra | Criar | pode | · | · |
| Obra | Editar dados | pode | · | · |
| Obra | Apagar · só a obra vazia, sem nada lançado (com lançamento vira Concluída) | pode | · | · |
| Obra | Mudar situação (Paralisada, Concluída) | pode | · | · |
| Obra | % de avanço · o banco calcula | ninguém | ninguém | ninguém |
| ★ Valor do contrato da obra | Ver | pode | · | · |
| ★ Valor do contrato da obra | Criar, editar | pode | · | · |
| Equipe da obra | Ver · em quais obras a própria pessoa está | pode | só os dele | só os dele |
| Equipe da obra | Pôr e tirar pessoa da obra | pode | · | · |
| Usuários | Ver a lista de contas | pode | · | · |
| ★ Usuários | Ver e-mail de outra pessoa | pode | · | · |
| Usuários | Liberar, mudar perfil, bloquear · nunca o próprio | pode | · | · |
| Usuários | Criar conta · pelo painel de admin | pode | · | · |
| Usuários | Apagar · ninguém apaga, bloqueia | · | · | · |
| Meu perfil | Ver e editar o próprio nome e a senha | só os dele | só os dele | só os dele |
| ★ Fornecedores | Ver ficha completa (CNPJ, telefone, e-mail) | pode | pode | · |
| Fornecedores | Ver só o nome · na Qualidade | pode | pode | · |
| Fornecedores | Criar, editar | pode | pode | · |
| Fornecedores | Apagar · só sem nada ligado | pode | pode | · |
| ★ Pagamentos | Ver | pode | · | · |
| Pagamentos | Criar, editar | pode | · | · |
| Pagamentos | Apagar · só sem vínculo | pode | · | · |
| Pagamentos | Marcar "Dispensa nota" · só sem vínculo | pode | · | · |
| ★ Notas fiscais | Ver | pode | · | · |
| Notas fiscais | Criar, editar | pode | · | · |
| Notas fiscais | Apagar · só sem vínculo | pode | · | · |
| Conciliação | Ver | pode | · | · |
| Conciliação | Vincular, desfazer vínculo | pode | · | · |
| Conciliação | Situação e valor vinculado · o banco calcula | ninguém | ninguém | ninguém |
| Diário | Ver | pode | pode | · |
| Diário | Criar · um por obra por dia | pode | pode | · |
| Diário | Editar · Campo só o próprio e só até 7 dias depois do dia | pode | só os dele | · |
| Diário | Apagar | pode | pode | · |
| Fotos | Ver · Cliente só as liberadas a ele | pode | pode | pode |
| Fotos | Criar · nasce escondida do cliente | pode | pode | · |
| Fotos | Editar legenda | pode | pode | · |
| Fotos | Liberar ou esconder para o cliente | pode | · | · |
| Fotos | Apagar | pode | pode | · |
| Equipamentos | Ver | pode | pode | · |
| ★ Equipamentos | Ver a locadora | pode | pode | · |
| Equipamentos | Cadastrar, editar dados | pode | pode | · |
| Equipamentos | Mover de obra, mudar situação | pode | pode | · |
| Equipamentos | Apagar | pode | pode | · |
| Serviços (cronograma) | Ver · quantidades sem preço | pode | pode | · |
| Serviços (cronograma) | Criar, editar | pode | · | · |
| Serviços (cronograma) | Atualizar % realizado · só para mais | pode | pode | · |
| Serviços (cronograma) | Apagar · só se nunca foi medido | pode | · | · |
| ★ Preço dos serviços | Ver, criar, editar | pode | · | · |
| Planejamento (EAP, calendário, restrições, semana) | Ver | pode | pode | · |
| Planejamento (EAP, calendário, restrições, semana) | Criar, editar | pode | pode | · |
| Planejamento (EAP, calendário, restrições, semana) | Marcar feito / não feito · com motivo | pode | pode | · |
| Planejamento (EAP, calendário, restrições, semana) | Arquivar atividade da EAP | pode | pode | · |
| Planejamento (EAP, calendário, restrições, semana) | Apagar · só lançamento errado | pode | pode | · |
| ★ Medição do cliente | Ver | pode | · | · |
| Medição do cliente | Criar; editar · só em Rascunho | pode | · | · |
| Medição do cliente | Enviar, aprovar | pode | · | · |
| Medição do cliente | Mexer depois de Aprovada · ninguém reabre | · | · | · |
| Medição do cliente | Apagar · só em Rascunho | pode | · | · |
| ★ Empreiteiros (contratos e boletins) | Ver | pode | · | · |
| Empreiteiros (contratos e boletins) | Criar; editar · só em Elaboração | pode | · | · |
| Empreiteiros (contratos e boletins) | Enviar, aprovar, concluir | pode | · | · |
| Empreiteiros (contratos e boletins) | Lançar boletim | pode | · | · |
| Empreiteiros (contratos e boletins) | Apagar · só sem boletim | pode | · | · |
| Materiais: pedidos | Ver | pode | pode | · |
| Materiais: pedidos | Criar, mover de coluna, conferir recebimento | pode | pode | · |
| Materiais: pedidos | Apagar | pode | pode | · |
| Catálogo de materiais | Ver, criar, editar | pode | pode | · |
| Catálogo de materiais | Apagar · só sem uso | pode | pode | · |
| Estoque | Ver saldo e histórico | pode | pode | · |
| Estoque | Baixa manual, saldo mínimo | pode | pode | · |
| Estoque | Entrada e saída automáticas | ninguém | ninguém | ninguém |
| Estoque | Editar ou apagar movimento | · | · | · |
| Pendências | Ver, criar, mover, anotar | pode | pode | · |
| Pendências | Resolver · exige foto da correção | pode | pode | · |
| Pendências | Apagar | pode | · | · |
| Modelos de FVS | Ver | pode | pode | · |
| Modelos de FVS | Criar, editar · editar cria versão nova | pode | pode | · |
| Modelos de FVS | Apagar · só sem vistoria feita | pode | pode | · |
| Vistorias FVS | Ver, criar, responder, finalizar | pode | pode | · |
| Vistorias FVS | Mexer depois de concluída | · | · | · |
| Vistorias FVS | Apagar · só em andamento | pode | pode | · |
| Não conformidades | Ver, abrir, encaminhar, marcar corrigida | pode | pode | · |
| Não conformidades | Aprovar (fechar) e reprovar | pode | pode | · |
| Não conformidades | Apagar · nunca, fecha-se | · | · | · |
| Gemba Walk | Ver, criar, mover | pode | pode | · |
| Gemba Walk | Apagar | pode | · | · |
| Painel do dia | Ver · Campo só as obras dele, sem os contadores da conciliação | pode | pode | · |
| Comparativo das obras | Ver | pode | · | · |
| ★ Relatórios | Ver · mostram custo em R$ | pode | · | · |
| Histórico de mudanças | Ver | pode | · | · |
| Histórico de mudanças | Criar, editar, apagar · só o banco escreve | ninguém | ninguém | ninguém |

Pendente e conta bloqueada: nada, em linha nenhuma. Quem não fez login: nada.

## 5. O menu de cada perfil

- **Gestor:** Painel do dia · Conciliação · Obras · Comparativo · Relatórios · Diário · Planejamento ·
  Equipamentos · Materiais · Qualidade · Pagamentos · Notas fiscais · Empreiteiros · Fornecedores · Usuários ·
  Meu perfil. (Igual ao de hoje.)
- **Engenheiro de Campo:** Diário de hoje · Painel do dia · Planejamento · Equipamentos · Materiais ·
  Qualidade · Fornecedores · Diários anteriores · Meu perfil. (**Ganha** Painel do dia, Materiais e
  Fornecedores.)
- **Cliente:** Minha obra · Fotos · Meu perfil. (Igual ao de hoje.)

## 6. As perguntas que pegam (respostas de 13/12/2026)

Dinheiro e dado de terceiro
- [x] **Quem vê valor (R$)?** Só o Gestor: contrato, pagamento, nota, preço, medição, empreiteiro, relatórios.
  O Engenheiro de Campo nunca vê R$ (confirmado depois de conferir as células, 13/12/2026).
- [x] **Quantidades do cronograma sem preço:** o Engenheiro de Campo vê.
- [x] **Dado de terceiro:** o e-mail de outros usuários, só o Gestor. **Fornecedor: o Engenheiro de Campo vê a
  ficha completa (CNPJ, telefone, e-mail) e cadastra, edita e apaga** (decisão de 13/12/2026, que muda a
  resposta inicial "só o Gestor").
- [x] **O Cliente vê diário ou cronograma?** Não. Só o % de avanço e as fotos liberadas.
- [x] **Foto:** nasce **escondida** do cliente; só o Gestor libera. O Campo edita só a legenda.
- [x] **Materiais:** o Engenheiro de Campo **vê e mexe** (pedidos, catálogo, estoque). Nenhuma dessas telas
  mostra R$.
- [x] **Rascunho só do autor:** não existe. O diário vale ao salvar.

Apagar
- [x] Apagar de vez só o que não tem nada ligado; o banco recusa e a tela diz o que está ligado. Nada sai em
  cascata. Usuário nunca se apaga (bloqueia). Obra com lançamento vira Concluída; só a obra vazia se apaga.
- [x] O que outro módulo usa só sai sem nada ligado. Quem pode apagar está no quadro.
- [x] Foto e anexo saem junto quando o registro pode ser apagado; senão, travam.

Assinar e travar
- [x] **Nada se assina na v1.** As travas fazem o papel: diário fecha para o Campo 7 dias depois do dia,
  medição Aprovada trava, vistoria FVS Concluída trava.
- [x] **Medição Aprovada:** ninguém reabre. Correção entra no mês seguinte.
- [x] O que nasce depois do travado entra como registro novo, sem mexer no travado.

Quem dá poder a quem
- [x] Só o Gestor cria login, muda perfil, bloqueia e põe pessoa em obra. Ninguém muda o próprio perfil, e o
  app nunca fica sem Gestor ativo.
- [x] "Só os dele" (diário): `diarios.autor_id` já existe. O que nasceu sem dono só o Gestor alcança.

Obra
- [x] Só o Gestor vê todas as obras (toca as 12).
- [x] Obra Concluída continua visível para quem já via, só para leitura.
- [x] Só o Gestor abre obra nova, pelo próprio app.

Histórico
- [x] Haverá histórico de mudanças simples (quem, o quê, quando) para pagamentos, notas, medição e diário.
  Só o banco escreve; ninguém apaga, nem o Gestor.

Telas
- [x] Botão que a pessoa não pode usar não aparece; o menu segue o "Ver" (seção 5).
- [x] A barreira é o banco (RLS), não a tela.

## 7. Como o quadro vira app

1. `docs/permissoes/quadro.json`: o quadro inteiro, uma entrada por ação (`assunto.acao`), com o valor de
   cada perfil.
2. Um lugar só no código: `src/lib/permissoes.js`. Toda tela pergunta `pode('diario.apagar', perfil, dono)`;
   nenhuma tela decide sozinha por perfil.
3. Um teste em `tests/` confere o código contra o JSON, linha por linha, dentro do `npm run check`.
4. A barreira é o banco (RLS): uma política por ação, com a lista dos perfis que podem, nenhuma
   `using (true)`.
5. Um teste de permissões no banco: cada perfil tenta cada ação na obra dele e numa obra de outra pessoa.
6. Antes de abrir para gente de verdade, o teste do estranho: alguém usa o app como cada perfil e tenta o que
   não devia.

## 8. Mudar depois

Mudar uma permissão é mudar, de uma vez: este quadro, o JSON, o `src/lib/permissoes.js`, a regra do banco e
o teste de permissões. E uma linha aqui embaixo com a data, quem decidiu e por quê.

- 13/12/2026 · Rômulo · Primeira versão do quadro. Em relação ao plano: o Engenheiro de Campo passa a
  ver e mexer em Materiais, Fornecedores (ficha completa), Painel do dia (sem conciliação) e Equipamentos
  (inclusive cadastrar e apagar); passa a apagar diário, foto, planejamento, vistoria em andamento e modelos
  de FVS; passa a criar e editar modelos de FVS e aprovar/reprovar não conformidades. A foto passa a nascer
  escondida do cliente. Nenhuma conta se apaga.

## Em aberto

- [PENDENTE] **Equipamentos:** as cinco linhas ficaram sem a marca de confirmado na página. Estão gravadas
  como o Rômulo deixou (o Campo vê, cadastra, edita, move e apaga, e vê a locadora); confirmar.
- [PENDENTE] **Diário:** o Campo apaga qualquer diário das obras dele, mas edita só o que ele mesmo lançou.
  Confirmar se é isso, ou se apagar também deve ser "só os dele".
- [PENDENTE] **Cadastros compartilhados:** fornecedores, catálogo de materiais e modelos de FVS valem para
  **todas** as obras. Um Engenheiro de Campo que edita ou apaga um deles muda o que as outras obras veem.
  Foi decidido assim; confirmar depois de usar.
- [DESCOBRIR NO USO] Se o prazo de 7 dias para o Campo corrigir o diário está bom.
- [DESCOBRIR NO USO] Quantas obras cada Engenheiro de Campo toca.
