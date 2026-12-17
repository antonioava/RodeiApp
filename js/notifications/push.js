// Ativação dos lembretes (etapa 6).
// No iPhone (iOS 16.4+), Web Push só funciona com o app ADICIONADO À TELA DE INÍCIO
// e a permissão tem que ser pedida a partir de um toque (ex.: botão "Ativar lembretes").
import { getMessaging, getToken, isSupported } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-messaging.js';
import { doc, updateDoc, arrayUnion } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
import { app, db } from '../firebase/init.js';
import { vapidKey } from '../firebase/config.js';

export const estaNaTelaDeInicio = () =>
  window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;

/** Pede permissão, obtém o token do FCM e salva em users/{uid}.fcmTokens. Chamar num clique. */
export async function ativarLembretes(uid) {
  if (!(await isSupported())) throw new Error('Este navegador não suporta notificações. No iPhone, adicione o Rodei à Tela de Início.');
  const permissao = await Notification.requestPermission();
  if (permissao !== 'granted') throw new Error('Permissão de notificação negada.');
  const registro = await navigator.serviceWorker.ready;
  const token = await getToken(getMessaging(app), { vapidKey, serviceWorkerRegistration: registro });
  await updateDoc(doc(db, 'users', uid), { fcmTokens: arrayUnion(token) });
  return token;
}
