// Fotos (cupom de estacionamento e de abastecimento) no Firebase Storage:
//   users/{uid}/viagens/{viagemId}-{campo}.jpg
//   users/{uid}/abastecimentos/{abastId}-{campo}.jpg
//
// O SDK do Storage não tem fila offline. Por isso a foto (já reduzida) vai primeiro
// para uma fila no IndexedDB e é enviada quando houver internet.
import { ref, uploadBytes, getDownloadURL } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-storage.js';
import { storage } from '../firebase/init.js';
import { reduzirImagem } from '../lib/imagem.js';
import { atualizarViagem, atualizarAbastecimento } from './db.js';

const BANCO = 'rodei-fotos';
const LOJA = 'pendentes';

function abrir() {
  return new Promise((ok, erro) => {
    const r = indexedDB.open(BANCO, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(LOJA, { keyPath: 'caminho' });
    r.onsuccess = () => ok(r.result);
    r.onerror = () => erro(r.error);
  });
}

async function operar(modo, fn) {
  const banco = await abrir();
  return new Promise((ok, erro) => {
    const tx = banco.transaction(LOJA, modo);
    const r = fn(tx.objectStore(LOJA));
    tx.oncomplete = () => ok(r?.result);
    tx.onerror = () => erro(tx.error);
  });
}

/**
 * Reduz a foto, guarda na fila e tenta enviar.
 * tipo: 'viagens' | 'abastecimentos'; campo: 'fotoEstacionamento' | 'fotoCupom'.
 */
export async function anexarFoto(uid, tipo, id, campo, arquivo) {
  const blob = await reduzirImagem(arquivo);
  const caminho = `users/${uid}/${tipo}/${id}-${campo}.jpg`;
  await operar('readwrite', (loja) => loja.put({ caminho, uid, tipo, id, campo, blob }));
  enviarPendentes();
}

let enviando = false;

/** Envia as fotos pendentes. Chamado ao abrir o app e quando a internet volta. */
export async function enviarPendentes() {
  if (enviando || !navigator.onLine) return;
  enviando = true;
  try {
    const itens = await operar('readonly', (loja) => loja.getAll());
    for (const item of itens) {
      const r = ref(storage, item.caminho);
      await uploadBytes(r, item.blob, { contentType: 'image/jpeg' });
      const url = await getDownloadURL(r);
      const atualizar = item.tipo === 'viagens' ? atualizarViagem : atualizarAbastecimento;
      atualizar(item.uid, item.id, { [item.campo]: { caminho: item.caminho, url } });
      await operar('readwrite', (loja) => loja.delete(item.caminho));
    }
  } catch (e) {
    console.warn('[Rodei] envio de fotos adiado', e);
  } finally {
    enviando = false;
  }
}

window.addEventListener('online', enviarPendentes);
