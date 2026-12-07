// Fornecedores — cadastro COMPARTILHADO entre as obras (não tem obra_id).
// Os pagamentos e as notas de cada um continuam presos à obra.
import { listarFornecedores } from '../lib/dados'
import { Cabecalho, Bloco, Carregando, Erro, Vazio } from '../components'
import { useCarga } from '../components/useCarga'

export function Fornecedores() {
  const { data, erro, carregando } = useCarga(() => listarFornecedores())
  const cabecalho = <Cabecalho titulo="Fornecedores" sub="Cadastro usado por todas as obras" />
  if (carregando) return <>{cabecalho}<Carregando /></>
  if (erro) return <>{cabecalho}<Erro texto={erro} /></>
  return (
    <>
      {cabecalho}
      <div className="miolo">
        {data.length === 0
          ? <Vazio icone="fornecedor" titulo="Nenhum fornecedor cadastrado" texto="Eles também podem ser criados direto no lançamento do pagamento." />
          : (
            <Bloco titulo={`${data.length} fornecedores`}>
              {data.map((f) => (
                <div key={f.id} className="linha-item">
                  <div className="corpo">
                    <div className="titulo">{f.nome}</div>
                    <div className="meta">{f.documento && <span>{f.documento}</span>}{f.telefone && <span>{f.telefone}</span>}{f.email && <span>{f.email}</span>}</div>
                  </div>
                </div>
              ))}
            </Bloco>
          )}
      </div>
    </>
  )
}
