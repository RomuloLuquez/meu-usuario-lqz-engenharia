// Foto da obra e o jeito de tirar uma. A foto vem do bucket privado com endereço assinado (url);
// foto de exemplo, sem arquivo, mostra só a cor.
import { useRef, useState } from 'react'
import { tamanhoReduzido, motivoParaNaoEnviarFoto, FOTO_QUALIDADE, FOTO_TAMANHO_MAXIMO } from '../lib/diario'
import { Icon } from './index'

export function Foto({ foto, legenda, children }) {
  return (
    <div className="foto" style={{ background: foto.cor ?? 'var(--linha)' }}>
      {foto.url && <img src={foto.url} alt={foto.legenda ?? 'Foto da obra'} loading="lazy" />}
      <span>{legenda ?? foto.legenda ?? 'Foto'}</span>
      {children}
    </div>
  )
}

// Reduz a foto no aparelho: lado maior até 1.600 px, JPEG. Respeita a foto em pé do celular.
export async function reduzirFoto(arquivo) {
  const imagem = await createImageBitmap(arquivo, { imageOrientation: 'from-image' })
  const { largura, altura } = tamanhoReduzido(imagem.width, imagem.height)
  const tela = document.createElement('canvas')
  tela.width = largura
  tela.height = altura
  tela.getContext('2d').drawImage(imagem, 0, 0, largura, altura)
  imagem.close?.()
  return new Promise((pronto, falhou) => tela.toBlob(
    (blob) => (blob ? pronto(blob) : falhou(new Error('sem imagem'))), 'image/jpeg', FOTO_QUALIDADE))
}

// Botão "Tirar foto": abre a câmera no celular (ou a galeria no computador), reduz e entrega.
export function TirarFoto({ diarioId, avisar, aoEscolher }) {
  const entrada = useRef(null)
  const [enviando, setEnviando] = useState(false)

  async function escolheu(e) {
    const arquivo = e.target.files?.[0]
    e.target.value = '' // a mesma foto pode ser escolhida de novo
    if (!arquivo) return
    const motivo = motivoParaNaoEnviarFoto({ diarioId, tipo: arquivo.type })
    if (motivo) { avisar(motivo); return }
    setEnviando(true)
    let reduzida
    try {
      reduzida = await reduzirFoto(arquivo)
    } catch {
      setEnviando(false)
      avisar('Não consegui abrir esta foto. Tire de novo pela câmera.')
      return
    }
    if (reduzida.size > FOTO_TAMANHO_MAXIMO) { setEnviando(false); avisar('A foto ficou grande demais. Tente outra.'); return }
    await aoEscolher(reduzida)
    setEnviando(false)
  }

  return (
    <>
      <input ref={entrada} type="file" accept="image/*" capture="environment" className="foto-input"
        onChange={escolheu} aria-label="Tirar foto" tabIndex={-1} />
      <button type="button" className="add-foto" disabled={enviando} onClick={() => (diarioId ? entrada.current?.click() : avisar(motivoParaNaoEnviarFoto({ diarioId })))}>
        <Icon nome="camera" />{enviando ? 'Enviando…' : 'Tirar foto'}
      </button>
    </>
  )
}
