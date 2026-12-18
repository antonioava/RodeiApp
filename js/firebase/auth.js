// Login por e-mail e senha. A conta da cliente é criada por você no Console do Firebase.
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import { auth } from './init.js';

export const usuarioAtual = () => auth.currentUser;
export const aoMudarUsuario = (cb) => onAuthStateChanged(auth, cb);
export const entrar = (email, senha) => signInWithEmailAndPassword(auth, email, senha);
export const sair = () => signOut(auth);
// Depois de criar a senha nova, o link leva de volta ao app.
export const recuperarSenha = (email) => sendPasswordResetEmail(auth, email, { url: new URL('./', location.href).href });
