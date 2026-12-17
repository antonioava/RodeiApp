// Configuração do projeto Firebase.
// Copie os valores de: Console do Firebase > Configurações do projeto > Seus apps > App da Web.
// Esses valores NÃO são secretos (a segurança vem das regras do Firestore/Storage),
// então podem ficar no repositório público.
export const firebaseConfig = {
  apiKey: 'COLE_AQUI',
  authDomain: 'COLE_AQUI.firebaseapp.com',
  projectId: 'COLE_AQUI',
  storageBucket: 'COLE_AQUI.firebasestorage.app',
  messagingSenderId: 'COLE_AQUI',
  appId: 'COLE_AQUI',
};

// Chave VAPID para notificações (Cloud Messaging > Certificados push da Web).
export const vapidKey = 'COLE_AQUI';

export const configurado = !Object.values(firebaseConfig).some((v) => v.includes('COLE_AQUI'));
