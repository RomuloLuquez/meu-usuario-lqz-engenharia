// Entrada "de exemplo": escolhe quem você é, sem senha.
// Some na Etapa 7, quando o login de verdade (e-mail e senha) entrar.
import { useEffect, useState } from 'react'
import { listarPerfisDeExemplo } from '../lib/dados'
import { Marca } from '../components'

export default function Login({ onEntrar }) {
  const [perfis, setPerfis] = useState([])
  useEffect(() => { listarPerfisDeExemplo().then(({ data }) => setPerfis(data ?? [])) }, [])

  return (
    <div className="entrada">
      <div className="entrada-caixa">
        <Marca />
        <h1>Entrar</h1>
        <p>Versão de teste, com dados de exemplo. Escolha quem você quer ser:</p>
        <div className="entrada-lista">
          {perfis.map((p) => (
            <button key={p.id} type="button" onClick={() => onEntrar(p.id)}>
              <b>{p.nome}</b>
              <span>{p.role}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
