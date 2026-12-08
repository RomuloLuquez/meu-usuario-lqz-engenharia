# Diário de testes aprovados

Uma linha por item aprovado na página "Testes do LQZ Engenharia": data, o que mudou, o que passou.

## Rodada 1 · Estoque de materiais · 07/12/2026

- 07/12/2026 · Materiais · contador "Insumos críticos" mostra 2 na APTO302 e abre a aba Estoque.
- 07/12/2026 · Materiais · aba Estoque: "Só críticos" e busca sem acento filtram certo.
- 07/12/2026 · Materiais · histórico do material: saldo, mínimo, saídas e entradas do mais novo para o mais antigo.
- 07/12/2026 · Materiais · baixa de estoque válida baixa o saldo e marca Crítico; o contador sobe.
- 07/12/2026 · Materiais · baixa maior que o saldo é recusada com aviso de quanto tem.
- 07/12/2026 · Materiais · baixa com data no futuro é recusada.
- 07/12/2026 · Materiais · material com saldo 0 não aparece na lista da baixa.
- 07/12/2026 · Materiais · conferência com quantidade recebida menor: entra só o que chegou, com observação no cartão.
- 07/12/2026 · Materiais · quantidade recebida vazia impede o pedido de andar.
- 07/12/2026 · Materiais · entrega na frente tira do estoque só o que sobrou do lote.
- 07/12/2026 · Materiais · obra EMLR vê só o próprio estoque (areia 3,5 m³, 0 críticos).

## Rodada 2 · Planejamento: aba EAP · 07/12/2026

- 07/12/2026 · Planejamento · EAP em árvore com código automático (1, 1.1, 2.1...), datas, dias úteis, % e situação.
- 07/12/2026 · Planejamento · + Subatividade cria a 2.3 dentro de Hidráulica, com a data de hoje já preenchida.
- 07/12/2026 · Planejamento · formulário recusa nome vazio e término antes do início; duplo clique cria uma só.
- 07/12/2026 · Planejamento · editar muda a atividade de lugar; a lista "Fica dentro de" não oferece a própria nem as filhas.
- 07/12/2026 · Planejamento · arquivar pede confirmação, leva as filhas junto e renumera; desarquivar devolve tudo.
- 07/12/2026 · Planejamento · trocar de obra troca a EAP inteira (EMLR só com as 3 dela).
- 07/12/2026 · Planejamento · Engenheiro de Campo planeja na EAP e não vê valor em R$ em nenhuma aba.
- 07/12/2026 · Planejamento · cartão Semana do Painel abre Curto prazo; botão da obra abre Longo prazo.
- 07/12/2026 · Planejamento · subatividade arquivada dentro de grupo arquivado só volta com o grupo.
- 07/12/2026 · Planejamento · Longo prazo: barras por semanas e por meses, linha de hoje e atrasadas em vermelho.
- 07/12/2026 · Planejamento · Longo prazo no celular vira lista; Engenheiro de Campo não vê R$.
- 07/12/2026 · Planejamento · atualizar % (0 a 100, recusa 150) e o grupo recalcula; grupo não recebe % à mão.
- 07/12/2026 · Planejamento · calendário da obra: sábado, feriado da obra, remover pede confirmação, sem dia nenhum não salva.
- 07/12/2026 · Planejamento · APTO302 e EMLR com calendário e cronograma próprios.
- 08/12/2026 · Planejamento · Médio prazo: quadro por semana com abertas, vencidas em vermelho e "veio de semana passada".
- 08/12/2026 · Planejamento · Médio prazo: filtros de semanas (3 a 6), responsável e mostrar resolvidas.
- 08/12/2026 · Planejamento · Médio prazo: setas mudam de semana; a ← fica apagada na semana atual.
- 08/12/2026 · Planejamento · Médio prazo: + Restrição recusa campos vazios; duplo clique cria uma só (Engenheiro de Campo, sem R$).
- 08/12/2026 · Planejamento · Médio prazo: resolver, mostrar resolvidas riscadas e reabrir.
- 08/12/2026 · Planejamento · Médio prazo: editar e excluir com confirmação; Cancelar não apaga.
- 08/12/2026 · Planejamento · Médio prazo: arquivar a atividade tira as restrições dela; desarquivar devolve.
- 08/12/2026 · Planejamento · Médio prazo: EMLR só com a restrição dela; no celular as semanas empilham.
