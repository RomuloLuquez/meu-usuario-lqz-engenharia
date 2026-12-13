// Roda antes de tudo (primeiro import do main.jsx): o link "esqueci minha senha" chega com
// "#...type=recovery" no endereço, e o Supabase apaga o endereço logo depois de ler.
// A marca fica na aba até a senha nova ser salva, e sobrevive ao F5.
export const CHAVE_RECUPERACAO = 'lqz:trocando-senha'

if (window.location.hash.includes('type=recovery')) sessionStorage.setItem(CHAVE_RECUPERACAO, '1')
