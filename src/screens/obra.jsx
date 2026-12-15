// Obra (com abas) — a ficha da obra escolhida. Gestor.
import { telaPermitida, pode } from '../lib/permissoes'
import { rotuloDoPapel } from '../lib/acesso'
import { useState } from 'react'
import { useObra } from '../lib/ObraContext'
import { FolhaObra } from './obras'
import {
  editarObra, apagarObra, buscarContratoDaObra, resumoDaConciliacao, listarPagamentos, listarDiarios, listarServicos,
  listarEquipamentos, listarMedicoes, listarEquipeDaObra,
} from '../lib/dados'
import { dataBR, dataCurta, mesDeReferencia, reais, arredondar, hojeIso } from '../lib/formato'
import { servicoAtrasado } from '../lib/obras'
import { Cabecalho, Abas, Bloco, Etiqueta, Carregando, Erro, Icon } from '../components'
import { useCarga, juntar } from '../components/useCarga'

const ABAS = ['Resumo', 'Diário', 'Cronograma', 'Equipamentos', 'Medição', 'Financeiro', 'Equipe']

export function Obra({ goto, avisar, perfil, aba: abaInicial }) {
  // Atalho para tela que a pessoa não abre (módulo desligado) não aparece.
  const abre = (tela) => telaPermitida(perfil, tela)
  const { obra, obras, guardarObra, tirarObra } = useObra()
  const [aba, setAba] = useState(ABAS.includes(abaInicial) ? abaInicial : 'Resumo')
  const [editando, setEditando] = useState(false)

  async function salvar(dados) {
    const { data, erro } = await editarObra(obra.id, dados, obras)
    if (erro) { avisar(erro); return false }
    guardarObra(data)
    setEditando(false)
    avisar('Obra salva')
    return true
  }

  async function apagar() {
    const { erro } = await apagarObra(obra.id)
    if (erro) { avisar(erro); return false }
    avisar(`Obra ${obra.codigo} apagada`)
    goto('obras')
    tirarObra(obra.id)
    return true
  }

  const folhaEditar = editando && (
    <FolhaObra titulo="Editar obra" inicial={obra} outras={obras} onSalvar={salvar}
      onApagar={pode('obra.apagar', perfil) ? apagar : undefined} onFechar={() => setEditando(false)} />
  )
  const { data, erro, carregando } = useCarga(() => juntar({
    contrato: buscarContratoDaObra(), conciliacao: resumoDaConciliacao(), pagamentos: listarPagamentos(),
    diarios: listarDiarios(), servicos: listarServicos(), equipamentos: listarEquipamentos(),
    medicoes: listarMedicoes(), equipe: listarEquipeDaObra(),
  }))

  const cabecalho = (
    <Cabecalho titulo={obra.nome} sub={`${obra.percentual_avanco}% concluída`} onVoltar={() => goto('obras')}
      acao={pode('obra.editar', perfil) && <button type="button" className="acao-topo" onClick={() => setEditando(true)}>Editar</button>}>
      <Abas abas={ABAS} atual={aba} onTrocar={setAba} rotulo="Partes da obra" />
    </Cabecalho>
  )
  if (carregando) return <>{cabecalho}<Carregando />{folhaEditar}</>
  if (erro) return <>{cabecalho}<Erro texto={erro} />{folhaEditar}</>
  const d = data
  const hoje = hojeIso()

  let conteudo
  if (aba === 'Resumo') {
    const totalPago = arredondar(d.pagamentos.reduce((s, p) => s + p.valor, 0))
    const ultimo = d.diarios[0]
    conteudo = (
      <Bloco titulo="Ficha da obra" direita={<Etiqueta lista="obra" valor={obra.situacao} />}>
        <div className="ficha">
          <div><span className="rotulo">Código</span><b>{obra.codigo}</b></div>
          <div><span className="rotulo">Tipo</span><b>{obra.tipo}</b></div>
          <div><span className="rotulo">Cliente (contratante)</span><b>{obra.contratante}</b></div>
          <div><span className="rotulo">Endereço</span><b>{obra.endereco ?? '—'}</b></div>
          <div><span className="rotulo">Início</span><b>{dataBR(obra.data_inicio)}</b></div>
          <div><span className="rotulo">Data-meta de entrega</span><b>{dataBR(obra.data_prevista_termino)}</b></div>
          <div><span className="rotulo">Valor do contrato</span><b>{d.contrato ? reais(d.contrato.valor_contrato) : '—'}</b></div>
          <div><span className="rotulo">Total pago</span><b>{reais(totalPago)}</b></div>
          <div><span className="rotulo">Pendências de conciliação</span><b>{d.conciliacao.pagamentosSemNota} pag. · {d.conciliacao.notasSemPagamento} notas</b></div>
          <div><span className="rotulo">Último diário</span><b>{ultimo ? dataBR(ultimo.data) : 'nenhum'}</b></div>
        </div>
      </Bloco>
    )
  } else if (aba === 'Diário') {
    conteudo = (
      <Bloco titulo="Diários" direita={abre('diarios') && <button type="button" className="btn pequeno" onClick={() => goto('diarios')}>Abrir todos</button>}>
        {d.diarios.length === 0 ? <div className="bloco-corpo">Nenhum diário lançado ainda.</div>
          : d.diarios.slice(0, 5).map((x) => (
            <button key={x.id} type="button" className="linha-item" onClick={() => goto('dia', { id: x.id, data: x.data })}>
              <div className="corpo"><div className="titulo">{dataBR(x.data)} · {x.clima}</div><div className="meta"><span>{x.atividades}</span></div></div>
              <div className="num-dir">{x.efetivo_proprio + x.efetivo_terceiros}<small>efetivo</small></div>
            </button>
          ))}
      </Bloco>
    )
  } else if (aba === 'Cronograma') {
    conteudo = (
      <Bloco titulo="Serviços do cronograma" direita={abre('planejamento') && <button type="button" className="btn pequeno" onClick={() => goto('planejamento', { aba: 'Longo prazo' })}>Planejamento</button>}>
        {d.servicos.length === 0
          ? <div className="bloco-corpo">Esta obra ainda não tem cronograma. Cadastre os serviços em Medição → Serviços da obra.</div>
          : d.servicos.map((s) => (
            <div key={s.id} className="linha-item">
              <div className="corpo"><div className="titulo">{s.item} · {s.descricao}</div>
                <div className="meta"><span>{dataCurta(s.inicio_previsto)} a {dataCurta(s.fim_previsto)}</span>{servicoAtrasado(s, hoje) && <Etiqueta cor="crit">Atrasado</Etiqueta>}</div>
              </div>
              <div className="num-dir">{s.percentual_realizado}%</div>
            </div>
          ))}
      </Bloco>
    )
  } else if (aba === 'Equipamentos') {
    conteudo = (
      <Bloco titulo="Equipamentos nesta obra" direita={abre('equipamentos') && <button type="button" className="btn pequeno" onClick={() => goto('equipamentos')}>Abrir</button>}>
        {d.equipamentos.length === 0 ? <div className="bloco-corpo">Nenhum equipamento nesta obra.</div>
          : d.equipamentos.map((e) => (
            <div key={e.id} className="linha-item"><div className="corpo"><div className="titulo">{e.nome}</div><div className="meta"><span>{e.origem}</span></div></div><Etiqueta lista="equipamento" valor={e.situacao} /></div>
          ))}
      </Bloco>
    )
  } else if (aba === 'Medição') {
    conteudo = (
      <Bloco titulo="Medições" direita={<button type="button" className="btn pequeno" onClick={() => goto('servicos')}>Serviços da obra</button>}>
        {d.medicoes.length === 0 ? <div className="bloco-corpo">Esta obra ainda não tem medições.</div>
          : d.medicoes.map((m) => (
            <button key={m.id} type="button" className="linha-item" onClick={() => goto('medicao', { id: m.id })}>
              <div className="corpo"><div className="titulo">{mesDeReferencia(m.mes_referencia.slice(0, 7))}</div></div>
              <Etiqueta lista="medicao" valor={m.situacao} />
            </button>
          ))}
      </Bloco>
    )
  } else if (aba === 'Financeiro') {
    conteudo = (
      <div className="atalhos">
        {abre('pagamentos') && <button type="button" className="atalho" onClick={() => goto('pagamentos')}><Icon nome="pagamento" /><div><b>Pagamentos</b><span>{d.pagamentos.length} lançados · {d.conciliacao.pagamentosSemNota} sem nota</span></div></button>}
        {abre('notas') && <button type="button" className="atalho" onClick={() => goto('notas')}><Icon nome="nota" /><div><b>Notas fiscais</b><span>{d.conciliacao.notasSemPagamento} sem pagamento</span></div></button>}
      </div>
    )
  } else {
    conteudo = (
      <Bloco titulo="Equipe da obra">
        {!pode('equipe.ver', perfil) ? <div className="bloco-corpo">Quem está na equipe da obra aparece para o Admin mestre e o Gerente.</div>
          : d.equipe.length === 0 ? <div className="bloco-corpo">Ninguém incluído nesta obra ainda.</div>
          : d.equipe.map((m) => (
            <div key={m.id} className="linha-item"><div className="corpo"><div className="titulo">{m.nome}</div></div><Etiqueta cor="info">{rotuloDoPapel(m.role)}</Etiqueta></div>
          ))}
      </Bloco>
    )
  }

  return <>{cabecalho}<div className="miolo">{conteudo}</div>{folhaEditar}</>
}
