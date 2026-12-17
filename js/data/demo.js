// Modo demonstração: mesmos métodos do backend real, com dados de exemplo
// guardados no localStorage deste aparelho. Não usa a internet nem o Firebase.
import { hojeISO, inicioMes, fimMes, somarMeses, anoMes, deISO } from '../lib/datas.js';
import { custoCombustivel } from '../lib/calc.js';
import { reduzirImagem } from '../lib/imagem.js';

export const DEMO = true;
const CHAVE = 'rodei-demo-v1';

const PERFIL_DEMO = {
  nome: 'Mariana',
  carro: { modelo: 'Fiat Argo 1.3', placa: 'RDE-1A23' },
  kmlPadrao: 12,
  precoPadrao: 6.19,
  tituloRelatorio: 'Relatório de quilometragem',
  diaEntrega: 5,
  enviarPara: 'financeiro@empresa.com.br',
  lembretes: { antesEntrega: true, diaEntrega: true, semRegistro: true },
  favoritos: ['Escritório', 'Cliente Alfa', 'Fornecedor Beta'],
  viagemEmAndamento: null,
};

const LUGARES = ['Escritório', 'Cliente Alfa', 'Fornecedor Beta', 'Banco', 'Cartório', 'Cliente Gama', 'Obra Centro'];

// Gerador pseudoaleatório com semente fixa: os dados de exemplo saem sempre iguais.
function aleatorio(semente) {
  let s = semente;
  return () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
}

function gerarDados() {
  const rnd = aleatorio(42);
  const hoje = hojeISO();
  const viagens = [];
  const abastecimentos = [];
  let km = 48210;
  let local = 'Escritório';
  let id = 1;
  let kmUltimoAbast = null;

  // Do dia 1 do mês passado até ontem
  for (let d = inicioMes(somarMeses(anoMes(hoje), -1)); d < hoje; d = hojeISO(new Date(deISO(d).getTime() + 86400000))) {
    const dia = deISO(d).getDay();
    if (dia === 0 || dia === 6) { km += Math.round(rnd() * 30); continue; } // fim de semana: uso pessoal
    if (rnd() < 0.18) continue; // dia sem viagem

    if (rnd() < 0.3) {
      const preco = 5.99 + Math.round(rnd() * 40) / 100;
      // Litros coerentes com ~12 km/l desde o último abastecimento (tanque cheio)
      const litros = kmUltimoAbast ? Math.round(((km - kmUltimoAbast) / 12) * (0.95 + rnd() * 0.1) * 10) / 10 : 35;
      kmUltimoAbast = km;
      abastecimentos.push({ id: `a${id++}`, data: d, kmPainel: km, litros, precoLitro: preco, valor: Math.round(litros * preco * 100) / 100, combustivel: 'Gasolina' });
    }
    const n = 1 + Math.floor(rnd() * 3);
    for (let i = 0; i < n; i++) {
      let para = LUGARES[Math.floor(rnd() * LUGARES.length)];
      if (para === local) para = local === 'Escritório' ? 'Cliente Alfa' : 'Escritório';
      const kmIni = km;
      const rodado = 6 + Math.round(rnd() * 34);
      km += rodado;
      const preco = abastecimentos.at(-1)?.precoLitro ?? 6.19;
      const estac = rnd() < 0.15 ? [8, 10, 12, 15][Math.floor(rnd() * 4)] : 0;
      viagens.push({
        id: `v${id++}`, data: d, de: local, para, kmIni, kmFim: km, km: rodado, kmPessoal: 0,
        kml: 12, precoLitro: preco, custoComb: custoCombustivel(rodado, 12, preco), estacionamento: estac,
      });
      local = para;
    }
  }
  return { perfil: { ...PERFIL_DEMO, pagoAte: new Date(Date.now() + 20 * 86400000).toISOString() }, viagens, abastecimentos };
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
