// Modo demonstração: mesmos métodos do backend real, com dados de exemplo
// guardados no localStorage deste aparelho. Não usa a internet nem o Firebase.
import { hojeISO, inicioMes, fimMes, somarMeses, anoMes, deISO } from '../lib/datas.js';
import { custoCombustivel } from '../lib/calc.js';
import { reduzirImagem } from '../lib/imagem.js';

export const DEMO = true;
const CHAVE = 'rodei-demo-v2';

const PERFIL_DEMO = {
  nome: 'Juliana Alves',
  carro: { modelo: 'Onix 1.0', placa: 'ABC-1D23' },
  kmlPadrao: 11.2,
  precoPadrao: 6.25,
  tituloRelatorio: 'Controle de Quilometragem',
  diaEntrega: 5,
  enviarPara: 'Gestor · WhatsApp',
  lembretes: { antesEntrega: true, diaEntrega: true, semRegistro: true, diario: false },
  enviados: {},
  favoritos: ['Casa', 'Empresa', 'Escritório Centro'],
  viagemEmAndamento: null,
};

const CLIENTES = ['Cliente Silva', 'Construtora Alfa', 'Mercado Bom Preço', 'Clínica Vida', 'Silvana Modas', 'Escritório Centro'];

// Gerador pseudoaleatório com semente fixa: os dados de exemplo saem sempre iguais.
function aleatorio(semente) {
  let s = semente;
  return () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
}

const somarDia = (iso) => hojeISO(new Date(deISO(iso).getTime() + 86400000));

function gerarDados() {
  const rnd = aleatorio(7);
  const hoje = hojeISO();
  const viagens = [];
  const abastecimentos = [];
  let km = 41250;
  let id = 1;
  let kmUltimoAbast = null;
  let preco = 6.19;
  const KML = 11.2;
  const idaVolta = { Casa: 18 };
  let pessoal = 0; // km rodados no fim de semana: entram como uso pessoal na próxima viagem

  const viagem = (d, de, para, rodado, estac = 0) => {
    const kmIni = km;
    km += rodado;
    viagens.push({
      id: `v${id++}`, data: d, de, para, kmIni, kmFim: km, km: rodado, kmPessoal: 0,
      kml: KML, precoLitro: preco, custoComb: custoCombustivel(rodado, KML, preco), estacionamento: estac,
    });
    viagens.at(-1).kmPessoal = pessoal;
    pessoal = 0;
  };

  // Três meses para trás até ontem: casa → empresa → (cliente) → casa nos dias úteis.
  for (let d = inicioMes(somarMeses(anoMes(hoje), -3)); d < hoje; d = somarDia(d)) {
    const dia = deISO(d).getDay();
    if (dia === 0 || dia === 6) { const p = Math.round(rnd() * 25); km += p; pessoal += p; continue; } // fim de semana: uso pessoal
    if (rnd() < 0.1) continue; // folga

    if (kmUltimoAbast == null || km - kmUltimoAbast > 260) {
      preco = Math.round((6.1 + rnd() * 0.3) * 100) / 100;
      const litros = kmUltimoAbast ? Math.round(((km - kmUltimoAbast) / KML) * 100) / 100 : 38;
      kmUltimoAbast = km;
      abastecimentos.push({ id: `a${id++}`, data: d, kmPainel: km, litros, precoLitro: preco, valor: Math.round(litros * preco * 100) / 100, combustivel: 'Gasolina' });
    }
    viagem(d, 'Casa', 'Empresa', idaVolta.Casa + Math.round(rnd()));
    if (rnd() < 0.4) {
      const cliente = CLIENTES[Math.floor(rnd() * CLIENTES.length)];
      viagem(d, 'Empresa', cliente, 12 + Math.round(rnd() * 22), rnd() < 0.6 ? [8, 10, 12][Math.floor(rnd() * 3)] : 0);
      viagem(d, cliente, 'Casa', 15 + Math.round(rnd() * 16));
    } else {
      viagem(d, 'Empresa', 'Casa', idaVolta.Casa + Math.round(rnd()));
    }
  }

  // Relatórios dos meses anteriores já enviados.
  const enviados = {};
  for (let i = 1; i <= 3; i++) {
    const am = somarMeses(anoMes(hoje), -i);
    const entrega = `${somarMeses(am, 1)}-0${Math.min(4, 2 + i)}`;
    if (entrega <= hoje) enviados[am] = entrega;
  }
  return { perfil: { ...PERFIL_DEMO, enviados, pagoAte: new Date(Date.now() + 20 * 86400000).toISOString() }, viagens, abastecimentos };
}

function ler() {
  const bruto = localStorage.getItem(CHAVE);
  if (bruto) return JSON.parse(bruto);
  const dados = gerarDados();
  localStorage.setItem(CHAVE, JSON.stringify(dados));
  return dados;
}
const gravar = (dados) => localStorage.setItem(CHAVE, JSON.stringify(dados));
const alterar = (fn) => { const d = ler(); fn(d); gravar(d); };
const novoId = () => Math.random().toString(36).slice(2, 10);

export const reiniciarDemo = () => localStorage.removeItem(CHAVE);

/** Apaga tudo para a pessoa testar com os próprios dados (continua no modo demonstração). */
export const zerarDemo = () => gravar({
  perfil: { ...PERFIL_DEMO, nome: '', carro: { modelo: '', placa: '' }, favoritos: [], enviados: {}, zerado: true,
    pagoAte: new Date(Date.now() + 20 * 86400000).toISOString() },
  viagens: [], abastecimentos: [],
});

// ---- Perfil ----
export const carregarPerfil = async () => ler().perfil;
export const salvarAjustes = (_uid, campos) => alterar((d) => Object.assign(d.perfil, campos));
export const adicionarFavorito = (_uid, lugar) => alterar((d) => { if (!d.perfil.favoritos.includes(lugar)) d.perfil.favoritos.push(lugar); });
export const removerFavorito = (_uid, lugar) => alterar((d) => { d.perfil.favoritos = d.perfil.favoritos.filter((f) => f !== lugar); });
export const iniciarViagem = (_uid, dados) => alterar((d) => { d.perfil.viagemEmAndamento = { ...dados, iniciadaEm: Date.now() }; });
export const cancelarViagem = () => alterar((d) => { d.perfil.viagemEmAndamento = null; });

// ---- Viagens ----
export function salvarViagem(_uid, viagem, { limparAndamento = true } = {}) {
  const id = novoId();
  alterar((d) => { d.viagens.push({ ...viagem, id }); if (limparAndamento) d.perfil.viagemEmAndamento = null; });
  return id;
}
export const atualizarViagem = (_uid, id, campos) => alterar((d) => Object.assign(d.viagens.find((v) => v.id === id) || {}, campos));

const porData = (a, b) => (a.data === b.data ? (a.kmFim || a.kmPainel || 0) - (b.kmFim || b.kmPainel || 0) : a.data < b.data ? -1 : 1);
export const viagensEntre = async (_uid, ini, fim) => ler().viagens.filter((v) => v.data >= ini && v.data <= fim).sort(porData);
export const viagensDoMes = (uid, am) => viagensEntre(uid, inicioMes(am), fimMes(am));
export const ultimasViagens = async (_uid, n = 5) => [...ler().viagens].sort(porData).reverse().slice(0, n);
export const lugaresUsados = async () => [...new Set(ler().viagens.flatMap((v) => [v.para, v.de]))].filter(Boolean);
export async function lugares() {
  const mapa = new Map();
  [...ler().viagens].sort(porData).reverse().forEach((v) => { for (const n of [v.para, v.de]) if (n && !mapa.has(n)) mapa.set(n, v.data); });
  return [...mapa].map(([nome, ultima]) => ({ nome, ultima }));
}
export const excluirViagem = (_uid, id) => alterar((d) => { d.viagens = d.viagens.filter((v) => v.id !== id); });
export const excluirAbastecimento = (_uid, id) => alterar((d) => { d.abastecimentos = d.abastecimentos.filter((a) => a.id !== id); });

// ---- Abastecimentos ----
export function salvarAbastecimento(_uid, abast) {
  const id = novoId();
  alterar((d) => d.abastecimentos.push({ ...abast, id }));
  return id;
}
export const atualizarAbastecimento = (_uid, id, campos) => alterar((d) => Object.assign(d.abastecimentos.find((a) => a.id === id) || {}, campos));
export const abastecimentosDoMes = async (_uid, am) => ler().abastecimentos.filter((a) => a.data >= inicioMes(am) && a.data <= fimMes(am)).sort(porData);
export const ultimosAbastecimentos = async (_uid, n = 10) => [...ler().abastecimentos].sort((a, b) => b.kmPainel - a.kmPainel).slice(0, n);

export async function ultimoRegistro() {
  const d = ler();
  const v = [...d.viagens].sort(porData).at(-1);
  const kmA = Math.max(0, ...d.abastecimentos.map((a) => a.kmPainel));
  return { ultimoKm: Math.max(v?.kmFim ?? 0, kmA) || null, ultimoDestino: v?.para ?? '' };
}

// ---- Fotos: no modo demonstração ficam no próprio aparelho ----
export async function anexarFoto(_uid, tipo, id, campo, arquivo) {
  const blob = await reduzirImagem(arquivo, 120 * 1024);
  const url = await new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(blob); });
  const atualizar = tipo === 'viagens' ? atualizarViagem : atualizarAbastecimento;
  try { atualizar(null, id, { [campo]: { url } }); } catch { /* sem espaço no aparelho: ignora a foto */ }
}
export const enviarPendentes = () => {};
