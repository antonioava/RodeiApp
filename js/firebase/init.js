// Inicializa o Firebase a partir do CDN oficial (sem bundler).
// Para atualizar o SDK, troque SDK_VERSAO em todos os imports deste arquivo.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import { getAuth } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import {
  initializeFirestore,
  persistentLocalCache,
  persistentSingleTabManager,
} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
import { getStorage } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-storage.js';
import { firebaseConfig } from './config.js';

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
// E-mails do Firebase (como o de redefinir senha) saem em português.
auth.languageCode = 'pt-BR';

// Cache persistente (IndexedDB): leituras e gravações funcionam offline
// e o SDK sincroniza com o Firestore quando a internet voltar.
export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({ tabManager: persistentSingleTabManager() }),
});

export const storage = getStorage(app);
