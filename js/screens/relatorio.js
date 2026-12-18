import api, { perfil } from '../data/api.js';
import { resumoMes } from '../lib/calc.js';
import { hojeISO, anoMes, somarMeses, nomeMes, paraBR, dataEntrega, fimMes } from '../lib/datas.js';
import { reais, km } from '../lib/formato.js';
import { esc, toast, topo, icone } from '../lib/ui.js';
import { dadosRelatorio } from '../reports/dados.js';
import { gerarPdf } from '../reports/pdf.js';
import { gerarPlanilha } from '../reports/planilha.js';
import { seletorMes, ligarSeletorMes } from './viagens.js';
import { fmtKmNum } from './viagem-comum.js';

const Mes = (am) => nomeMes(am).replace(/^./, (c) => c.toUpperCase()).replace(' de ', ' ');
const num2 = (n) => (n || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function baixar(arquivo) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(arquivo);
  a.download = arquivo.name;
  document.body.append(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}

export default async function relatorio(view, { uid, params }) {
  const amHoje = anoMes(hojeISO());
  const am = /^\d{4}-\d{2}$/.test(params?.[0] || '') ? params[0] : amHoje;
  const d = await dadosRelatorio(uid, am);
  const r = d.resumo;
  const p = perfil();
  const enviados = p.enviados || {};

  // Meses anteriores (até 6) com valor.
  const anteriores = (await Promise.all(Array.from({ length: 6 }, (_, i) => somarMeses(am, -(i + 1)))
    .map(async (m) => ({ am: m, resumo: resumoMes(await api.viagensDoMes(uid, m)) }))))
    .filter((m) => m.resumo.viagens > 0);

  const mesFechado = fimMes(am) < hojeISO();
  const cupons = d.viagens.filter((v) => v.estacionamento > 0).length;
  const pctTrabalho = r.kmTrabalho + r.kmPessoal ? Math.round((r.kmTrabalho / (r.kmTrabalho + r.kmPessoal)) * 100) : 100;
  const selo = enviados[am]
    ? `<span class="selo">${icone('check')} Enviado em ${paraBR(enviados[am]).slice(0, 5)}</span>`
    : r.viagens === 0 ? '<span class="selo selo--ambar">Sem viagens</span>'
      : mesFechado ? `<span class="selo">${icone('check')} Pronto pra enviar</span>` : '<span class="selo selo--ambar">Mês em andamento</span>';

  view.innerHTML = `${topo('Relatório', '', seletorMes(am, 'relatorio'))}
    <div class="colunas">
      <div>
        <section class="card">
          <div class="resumo-card__topo">${selo}<span>Entrega: ${paraBR(d.entrega).slice(0, 5)}</span></div>
          <p class="sub" style="font-size:15.5px">Total a receber</p>
          <div class="resumo-card__valor">${reais(r.total)}</div>
          <div class="linhas-valor">
            <div><span>Combustível · ${r.viagens} ${r.viagens === 1 ? 'viagem' : 'viagens'}</span><strong>${reais(r.combustivel)}</strong></div>
            <div><span>Estacionamento · ${cupons} ${cupons === 1 ? 'cupom' : 'cupons'}</span><strong>${reais(r.estacionamento)}</strong></div>
          </div>
          <div class="barra"><span style="width:${pctTrabalho}%"></span></div>
          <div class="barra-legenda"><strong>${km(r.kmTrabalho)} a trabalho</strong><span>${km(r.kmPessoal)} pessoal (fora)</span></div>
        </section>

        <div class="so-celular">${botoes()}</div>

      </div>
      <aside class="lateral">
        <div class="so-pc">${botoes()}</div>
        <section class="card">
          <div class="card__cabeca"><h2>Meses anteriores</h2></div>
          ${anteriores.length ? `<ul class="lista lista--meses">${anteriores.map((m) => `<li><span class="lista__ic lista__ic--cinza">${icone('relatorio')}</span>
            <a class="lista__corpo" href="#/relatorio/${m.am}" style="text-decoration:none;color:inherit"><div class="lista__t">${Mes(m.am)}</div>
            <div class="lista__s lista__s--verde">${enviados[m.am] ? `Enviado em ${paraBR(enviados[m.am]).slice(0, 5)}` : `Entrega ${paraBR(dataEntrega(m.am, p.diaEntrega || 5)).slice(0, 5)}`}</div></a>
            <span class="lista__v lista__v--escuro">${reais(m.resumo.total)}</span>
            <button class="lista__btn" data-baixar="${m.am}" aria-label="Baixar PDF de ${Mes(m.am)}">${icone('baixar')}</button></li>`).join('')}</ul>`
            : '<p class="vazio">Os meses anteriores aparecem aqui.</p>'}
        </section>
      </aside>
    </div>
        <section class="card so-pc" style="margin-top:14px">
          <div class="card__cabeca"><h2>Viagens de ${nomeMes(am).split(' de ')[0]}</h2><a href="#/viagens/${am}">Editar</a></div>
          ${d.viagens.length ? `<div class="tabela-wrap"><table class="tabela">
            <thead><tr><th>Data</th><th>Saída</th><th>Destino</th><th class="n">Km ini.</th><th class="n">Km fim</th><th class="n">Km</th><th class="n">R$/L</th><th class="n">Comb.</th><th class="n">Estac.</th><th class="n">Total</th></tr></thead>
            <tbody>${d.viagens.map((v) => `<tr><td>${paraBR(v.data).slice(0, 5)}</td><td>${esc(v.de)}</td><td>${esc(v.para)}</td>
              <td class="n">${fmtKmNum(v.kmIni)}</td><td class="n">${fmtKmNum(v.kmFim)}</td><td class="n"><strong>${v.km}</strong></td><td class="n">${num2(v.precoLitro)}</td>
              <td class="n">${num2(v.custoComb)}</td><td class="n">${v.estacionamento ? num2(v.estacionamento) : '–'}</td><td class="n"><strong>${num2((v.custoComb || 0) + (v.estacionamento || 0))}</strong></td></tr>`).join('')}</tbody>
            <tfoot><tr><td colspan="5">TOTAL</td><td class="n">${r.kmTrabalho}</td><td></td><td class="n">${num2(r.combustivel)}</td><td class="n">${num2(r.estacionamento)}</td><td class="n total">${num2(r.total)}</td></tr></tfoot>
          </table></div>` : '<p class="vazio">Nenhuma viagem neste mês.</p>'}
        </section>
`;
  ligarSeletorMes(view);

  // Gera os arquivos logo ao abrir: no iPhone o compartilhar precisa abrir logo após o toque.
  const prontos = Promise.all([gerarPdf(d), gerarPlanilha(d)]);
  prontos.catch((e) => console.error(e));

  const ocupado = async (botao, fn) => {
    const html = botao.innerHTML;
    botao.disabled = true; botao.textContent = 'Gerando…';
    try { await fn(); } catch (e) { if (e?.name !== 'AbortError') { console.error(e); toast('Não foi possível gerar o arquivo.'); } }
    finally { botao.disabled = false; botao.innerHTML = html; }
  };
  const marcarEnviado = () => api.salvarAjustes(uid, { enviados: { ...(perfil().enviados || {}), [am]: hojeISO() } });
  const titulo = `${p.tituloRelatorio || 'Controle de Quilometragem'} · ${Mes(am)}`;
  const texto = `${titulo}\nTotal a receber: ${reais(r.total)} (${km(r.kmTrabalho)} a trabalho).`;

  async function compartilhar(fallback) {
    const arquivos = await prontos;
    if (navigator.canShare?.({ files: arquivos })) { await navigator.share({ files: arquivos, title: titulo, text: texto }); marcarEnviado(); return; }
    if (navigator.canShare?.({ files: [arquivos[0]] })) { await navigator.share({ files: [arquivos[0]], title: titulo, text: texto }); marcarEnviado(); return; }
    arquivos.forEach(baixar);
    fallback();
    marcarEnviado();
  }

  const raiz = view.querySelector('.colunas');
  raiz.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-acao], [data-baixar]');
    if (!b) return;
    if (b.dataset.baixar) { ocupado(b, async () => baixar(await gerarPdf(await dadosRelatorio(uid, b.dataset.baixar)))); return; }
    const acao = b.dataset.acao;
    if (acao === 'pdf') ocupado(b, async () => baixar((await prontos)[0]));
    if (acao === 'xlsx') ocupado(b, async () => baixar((await prontos)[1]));
    if (acao === 'zap') ocupado(b, () => compartilhar(() => { window.open(`https://wa.me/?text=${encodeURIComponent(texto)}`, '_blank'); toast('Arquivos baixados. Anexe no WhatsApp.'); }));
    if (acao === 'email') ocupado(b, () => compartilhar(() => {
      const para = /@/.test(p.enviarPara || '') ? p.enviarPara : '';
      location.href = `mailto:${encodeURIComponent(para)}?subject=${encodeURIComponent(titulo)}&body=${encodeURIComponent(`${texto}\n\nSegue o relatório em anexo.`)}`;
      toast('Arquivos baixados. Anexe no e-mail.');
    }));
  });
}

const botoes = () => `
  <button class="btn btn--zap" data-acao="zap">${icone('whatsapp')} Enviar pelo WhatsApp</button>
  <div class="botoes-3">
    <button class="btn btn--claro" data-acao="email">${icone('email')} E-mail</button>
    <button class="btn btn--claro" data-acao="pdf"><span class="ic-pdf" style="display:grid">${icone('pdf')}</span> PDF</button>
    <button class="btn btn--claro" data-acao="xlsx"><span class="ic-planilha" style="display:grid">${icone('planilha')}</span> Planilha</button>
  </div>`;
