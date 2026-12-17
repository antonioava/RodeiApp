// Configuração do projeto Firebase.
// Copie os valores de: Console do Firebase > Configurações do projeto > Seus apps > App da Web.
// Esses valores NÃO são secretos (a segurança vem das regras do Firestore/Storage),
// então podem ficar no repositório público.
export const firebaseConfig = {
  apiKey: 'AIzaSyAqfdTrMjUj2879Z6k3AmwyXmDZ2WbVCxk',
  authDomain: 'rodei-10222.firebaseapp.com',
  projectId: 'rodei-10222',
  storageBucket: 'rodei-10222.firebasestorage.app',
  messagingSenderId: '651438505386',
  appId: '1:651438505386:web:1c3a655f1ce9936f7f3fd3',
};

// Chave VAPID para notificações (Cloud Messaging > Certificados push da Web).
export const vapidKey = 'BCRCPm_NjFkdyXO5XnzZP3-PQcLknePqfFn2w29CFTD23hxXRF_uu68iTzyl91XKbkPqUylCoiwCo4KwSNoLZ5k';

export const configurado = !Object.values(firebaseConfig).some((v) => v.includes('COLE_AQUI'));
