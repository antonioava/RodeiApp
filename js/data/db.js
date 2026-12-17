// Acesso ao Firestore. Estrutura:
//   users/{uid}                  perfil, favoritos, viagemEmAndamento, pagoAte (só você altera)
//   users/{uid}/viagens/{id}     uma viagem concluída
//   users/{uid}/abastecimentos/{id}
//
// Offline: o SDK grava no cache local e sincroniza depois. Por isso as gravações
// NÃO devem ser aguardadas com `await` na interface (a promessa só termina quando o servidor confirma).
import {
  doc, getDoc, setDoc, updateDoc, collection, query, where, orderBy, limit,
  getDocs, onSnapshot, serverTimestamp, arrayUnion, arrayRemove, deleteField, deleteDoc,
} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
import { db } from '../firebase/init.js';
import { inicioMes, fimMes } from '../lib/datas.js';

const refUsuario = (uid) => doc(db, 'users', uid);
const colViagens = (uid) => collection(db, 'users', uid, 'viagens');
const colAbast = (uid) => collection(db, 'users', uid, 'abastecimentos');

export const PERFIL_PADRAO = {
  nome: '',
  carro: { modelo: '', placa: '' },
  kmlPadrao: 10,
  precoPadrao: 6,
  tituloRelatorio: 'Relatório de quilometragem',
  diaEntrega: 5,
  enviarPara: '',
  lembretes: { antesEntrega: true, diaEntrega: true, semRegistro: true, diario: false },
  enviados: {},
  favoritos: [],
  viagemEmAndamento: null,
};

const semEsperar = (p) => { p.catch((e) => console.error('[Rodei] falha ao gravar', e)); };

// ---------- Perfil ----------

/** Lê o perfil; cria com valores padrão no primeiro acesso (sem pagoAte, que só você define). */
export async function carregarPerfil(uid) {
  const snap = await getDoc(refUsuario(uid));
  if (snap.exists()) return { ...PERFIL_PADRAO, ...snap.data() };
  semEsperar(setDoc(refUsuario(uid), { ...PERFIL_PADRAO, criadoEm: serverTimestamp() }));
  return { ...PERFIL_PADRAO };
}

export const ouvirPerfil = (uid, cb) => onSnapshot(refUsuario(uid), (s) => s.exists() && cb({ ...PERFIL_PADRAO, ...s.data() }));
export const salvarAjustes = (uid, campos) => semEsperar(updateDoc(refUsuario(uid), campos));

export const adicionarFavorito = (uid, lugar) => semEsperar(updateDoc(refUsuario(uid), { favoritos: arrayUnion(lugar) }));
export const removerFavorito = (uid, lugar) => semEsperar(updateDoc(refUsuario(uid), { favoritos: arrayRemove(lugar) }));

// ---------- Viagem em andamento ----------

export const iniciarViagem = (uid, dados) =>
  semEsperar(updateDoc(refUsuario(uid), { viagemEmAndamento: { ...dados, iniciadaEm: Date.now() } }));
export const cancelarViagem = (uid) => semEsperar(updateDoc(refUsuario(uid), { viagemEmAndamento: deleteField() }));

// ---------- Viagens ----------

/** Grava uma viagem concluída e limpa a viagem em andamento. Retorna o id (para a foto). */
export function salvarViagem(uid, viagem, { limparAndamento = true } = {}) {
  const ref = doc(colViagens(uid));
  semEsperar(setDoc(ref, { ...viagem, criadoEm: serverTimestamp() }));
  if (limparAndamento) cancelarViagem(uid);
  return ref.id;
}

export const atualizarViagem = (uid, id, campos) => semEsperar(updateDoc(doc(colViagens(uid), id), campos));
export const excluirViagem = (uid, id) => semEsperar(deleteDoc(doc(colViagens(uid), id)));

export async function viagensDoMes(uid, am) {
  const q = query(colViagens(uid), where('data', '>=', inicioMes(am)), where('data', '<=', fimMes(am)), orderBy('data'));
  return (await getDocs(q)).docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function ultimasViagens(uid, n = 5) {
  // Ordena só por data no servidor (dispensa índice composto) e desempata pelo km no app.
  const q = query(colViagens(uid), orderBy('data', 'desc'), limit(n * 3));
  return (await getDocs(q)).docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (a.data === b.data ? (b.kmFim || 0) - (a.kmFim || 0) : a.data < b.data ? 1 : -1))
    .slice(0, n);
}

export async function viagensEntre(uid, ini, fim) {
  const q = query(colViagens(uid), where('data', '>=', ini), where('data', '<=', fim), orderBy('data'));
  return (await getDocs(q)).docs.map((d) => ({ id: d.id, ...d.data() }));
}

/** Lugares já usados, para sugestões no campo "indo para". */
export async function lugaresUsados(uid) {
  const q = query(colViagens(uid), orderBy('data', 'desc'), limit(200));
  const lugares = new Set();
  (await getDocs(q)).forEach((d) => { lugares.add(d.data().para); lugares.add(d.data().de); });
  lugares.delete(undefined); lugares.delete('');
  return [...lugares];
}

/** Lugares já usados com a data da última visita (mais recentes primeiro). */
export async function lugares(uid) {
  const q = query(colViagens(uid), orderBy('data', 'desc'), limit(300));
  const mapa = new Map();
  (await getDocs(q)).forEach((d) => {
    const v = d.data();
    for (const nome of [v.para, v.de]) if (nome && !mapa.has(nome)) mapa.set(nome, v.data);
  });
  return [...mapa].map(([nome, ultima]) => ({ nome, ultima }));
}

// ---------- Abastecimentos ----------

export function salvarAbastecimento(uid, abast) {
  const ref = doc(colAbast(uid));
  semEsperar(setDoc(ref, { ...abast, criadoEm: serverTimestamp() }));
  return ref.id;
}

export const atualizarAbastecimento = (uid, id, campos) => semEsperar(updateDoc(doc(colAbast(uid), id), campos));
export const excluirAbastecimento = (uid, id) => semEsperar(deleteDoc(doc(colAbast(uid), id)));

export async function abastecimentosDoMes(uid, am) {
  const q = query(colAbast(uid), where('data', '>=', inicioMes(am)), where('data', '<=', fimMes(am)), orderBy('data'));
  return (await getDocs(q)).docs.map((d) => ({ id: d.id, ...d.data() }));
}

/** Últimos abastecimentos (para consumo médio e preço vigente). */
export async function ultimosAbastecimentos(uid, n = 10) {
  const q = query(colAbast(uid), orderBy('kmPainel', 'desc'), limit(n));
  return (await getDocs(q)).docs.map((d) => ({ id: d.id, ...d.data() }));
}

// ---------- Último km / último destino ----------

/** Último km do painel e último destino, para preencher a "Nova viagem". */
export async function ultimoRegistro(uid) {
  const [v] = await ultimasViagens(uid, 1);
  const [a] = await ultimosAbastecimentos(uid, 1);
  const kmV = v?.kmFim ?? null;
  const kmA = a?.kmPainel ?? null;
  return {
    ultimoKm: kmV == null ? kmA : kmA == null ? kmV : Math.max(kmV, kmA),
    ultimoDestino: v?.para ?? '',
  };
}

