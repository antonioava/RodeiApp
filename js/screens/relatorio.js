import { hojeISO, anoMes, somarMeses, nomeMes, paraBR } from '../lib/datas.js';
import { reais, km } from '../lib/formato.js';
import { esc, toast } from '../lib/ui.js';
import { dadosRelatorio } from '../reports/dados.js';
import { gerarPdf } from '../reports/pdf.js';
import { gerarPlanilha } from '../reports/planilha.js';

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

  view.innerHTML = `
    <div class="navmes"><button id="ant" aria-label="Mês anterior">‹</button><strong>${nomeMes(am).replace(/^./, (c) => c.toUpperCase())}</strong>
      <button id="prox" aria-label="Próximo mês" ${am >= amHoje ? 'disabled' : ''}>›</button></div>

    <section class="hero"><p class="hero__rotulo">Total a receber</p><div class="hero__valor">${reais(r.total)}</div>
      <div class="hero__dados"><div><strong>${reais(r.combustivel)}</strong>combustível</div><div><strong>${reais(r.estacionamento)}</strong>estacionamento</div></div></section>

    <div class="card"><div class="resumo">
      <div><span>Km a trabalho</span><strong>${km(r.kmTrabalho)}</strong></div>
      <div><span>Km pessoal</span><strong>${km(r.kmPessoal)}</strong></div>
      <div><span>Viagens</span><strong>${r.viagens}</strong></div>
      <div><span>Entrega</span><strong>${paraBR(d.entrega)}</strong></div></div></div>

    <div class="botoes">
      <button class="btn btn--destaque" id="enviar">📤 Enviar</button>
      <div class="botoes--2" style="display:grid;gap:10px">
        <button class="btn btn--secundario" id="pdf">📄 PDF</button>
        <button class="btn btn--secundario" id="xlsx">📊 Planilha</button></div>
    </div>
    ${d.perfil.enviarPara ? `<p class="sub" style="text-align:center;margin-top:-6px">Enviar para: ${esc(d.perfil.enviarPara)}</p>` : ''}

    <section class="card"><h2>Viagens</h2>
      ${d.viagens.length ? `<ul class="lista">${d.viagens.map((v) => `<li><div><div class="t">${esc(v.de)} → ${esc(v.para)}</div>
        <div class="s">${paraBR(v.data)} · ${km(v.km)}${v.estacionamento ? ` · estac. ${reais(v.estacionamento)}` : ''}</div></div>
        <div class="v">${reais((v.custoComb || 0) + (v.estacionamento || 0))}</div></li>`).join('')}</ul>`
        : '<p class="vazio">Nenhuma viagem neste mês.</p>'}
    </section>
    <section class="card"><h2>Abastecimentos</h2>
      ${d.abastecimentos.length ? `<ul class="lista">${d.abastecimentos.map((a) => `<li><div><div class="t">${paraBR(a.data)} · ${esc(a.combustivel)}</div>
        <div class="s">${a.litros.toLocaleString('pt-BR')} L a ${reais(a.precoLitro)}</div></div><div class="v">${reais(a.valor)}</div></li>`).join('')}</ul>`
        : '<p class="vazio">Nenhum abastecimento neste mês.</p>'}
    </section>`;

  view.querySelector('#ant').addEventListener('click', () => { location.hash = `#/relatorio/${somarMeses(am, -1)}`; });
  view.querySelector('#prox').addEventListener('click', () => { location.hash = `#/relatorio/${somarMeses(am, 1)}`; });

  const ocupado = async (botao, fn) => {
    const texto = botao.textContent;
    botao.disabled = true; botao.textContent = 'Gerando…';
    try { await fn(); } catch (e) { if (e?.name !== 'AbortError') { console.error(e); toast('Não foi possível gerar o arquivo.'); } }
    finally { botao.disabled = false; botao.textContent = texto; }
  };

  view.querySelector('#pdf').addEventListener('click', (e) => ocupado(e.currentTarget, async () => baixar((await prontos)[0])));
  view.querySelector('#xlsx').addEventListener('click', (e) => ocupado(e.currentTarget, async () => baixar((await prontos)[1])));
  // Gera os arquivos logo ao abrir a tela: no iPhone, o compartilhar precisa abrir
  // logo após o toque, sem esperar a geração.
  const prontos = Promise.all([gerarPdf(d), gerarPlanilha(d)]);
  prontos.catch(() => {});

  view.querySelector('#enviar').addEventListener('click', (e) => ocupado(e.currentTarget, async () => {
    const arquivos = await prontos;
    const titulo = `${d.perfil.tituloRelatorio || 'Relatório de quilometragem'} – ${nomeMes(am)}`;
    const texto = `${titulo}\nTotal a receber: ${reais(r.total)} (${km(r.kmTrabalho)} a trabalho).`;
    if (navigator.canShare?.({ files: arquivos })) {
      await navigator.share({ files: arquivos, title: titulo, text: texto });
    } else if (navigator.canShare?.({ files: [arquivos[0]] })) {
      await navigator.share({ files: [arquivos[0]], title: titulo, text: texto });
    } else {
      arquivos.forEach(baixar);
      toast('Arquivos baixados. Anexe no WhatsApp ou e-mail.');
    }
  }));
}
