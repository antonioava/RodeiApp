import { hojeISO, anoMes, somarMeses, nomeMes, paraBR } from '../lib/datas.js';
import { reais, km } from '../lib/formato.js';
import { esc, toast, icone, decoEstrada } from '../lib/ui.js';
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

  const mesTitulo = nomeMes(am).replace(/^./, (c) => c.toUpperCase());
  const totalViagem = (v) => (v.custoComb || 0) + (v.estacionamento || 0);
  const num2 = (n) => (n || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  view.innerHTML = `
    <header class="topo">
      <div class="topo__textos"><h1>Relatório</h1><p class="sub">Entrega até ${paraBR(d.entrega)}${d.perfil.enviarPara ? ` · enviar para ${esc(d.perfil.enviarPara)}` : ''}</p></div>
    </header>
    <div class="layout">
      <div class="layout__principal">
        <div class="navmes" style="margin-bottom:var(--espaco)"><button id="ant" aria-label="Mês anterior">${icone('voltar')}</button><strong>${mesTitulo}</strong>
          <button id="prox" aria-label="Próximo mês" ${am >= amHoje ? 'disabled' : ''}>${icone('avancar')}</button></div>

        <section class="hero">${decoEstrada()}
          <div><p class="hero__rotulo">${icone('carteira')}Total a receber</p><div class="hero__valor">${reais(r.total)}</div></div>
          <div class="hero__dados"><div class="hero__dado"><strong>${reais(r.combustivel)}</strong>combustível</div><div class="hero__dado"><strong>${reais(r.estacionamento)}</strong>estacionamento</div></div></section>

        <div class="card so-celular"><div class="resumo">
          <div><span>${icone('carro')}Km a trabalho</span><strong>${km(r.kmTrabalho)}</strong></div>
          <div><span>${icone('pin')}Km pessoal</span><strong>${km(r.kmPessoal)}</strong></div>
          <div><span>${icone('rota')}Viagens</span><strong>${r.viagens}</strong></div>
          <div><span>${icone('entrega')}Entrega</span><strong>${paraBR(d.entrega)}</strong></div></div></div>

        <div class="botoes so-celular">${botoes()}</div>

        <section class="card"><h2>Viagens</h2>
          ${d.viagens.length ? `
            <ul class="lista so-celular">${d.viagens.map((v) => `<li><div class="lista__ic">${icone('rota')}</div>
              <div class="lista__corpo"><div class="t">${esc(v.de)} ${icone('seta')} ${esc(v.para)}</div>
              <div class="s">${paraBR(v.data)} · ${km(v.km)}${v.estacionamento ? ` · estac. ${reais(v.estacionamento)}` : ''}</div></div>
              <div class="v">${reais(totalViagem(v))}</div></li>`).join('')}</ul>
            <div class="tabela-wrap so-pc"><table class="tabela">
              <thead><tr><th>Data</th><th>Saída</th><th>Destino</th><th class="num">Km</th><th class="num">R$/L</th><th class="num">Combustível</th><th class="num">Estac.</th><th class="num">Total</th></tr></thead>
              <tbody>${d.viagens.map((v) => `<tr><td>${paraBR(v.data).slice(0, 5)}</td><td>${esc(v.de)}</td><td>${esc(v.para)}</td>
                <td class="num">${v.km}</td>
                <td class="num">${num2(v.precoLitro)}</td><td class="num">${num2(v.custoComb)}</td><td class="num">${v.estacionamento ? num2(v.estacionamento) : '—'}</td>
                <td class="num forte">${reais(totalViagem(v))}</td></tr>`).join('')}</tbody>
              <tfoot><tr><td colspan="3">Total do mês</td><td class="num">${r.kmTrabalho.toLocaleString('pt-BR')}</td><td></td><td class="num">${num2(r.combustivel)}</td><td class="num">${num2(r.estacionamento)}</td><td class="num forte">${reais(r.total)}</td></tr></tfoot>
            </table></div>`
            : '<p class="vazio">Nenhuma viagem neste mês.</p>'}
        </section>
      </div>

      <aside class="layout__lado">
        <div class="card so-pc"><h2>${icone('enviar')} Enviar relatório</h2>
          <p class="sub" style="margin:-6px 0 14px">PDF e planilha de ${mesTitulo.toLowerCase()}, prontos para WhatsApp ou e-mail.</p>
          <div class="botoes" style="margin:0">${botoes()}</div></div>
        <div class="card so-pc"><div class="resumo">
          <div><span>${icone('carro')}Km a trabalho</span><strong>${km(r.kmTrabalho)}</strong></div>
          <div><span>${icone('pin')}Km pessoal</span><strong>${km(r.kmPessoal)}</strong></div>
          <div><span>${icone('rota')}Viagens</span><strong>${r.viagens}</strong></div>
          <div><span>${icone('entrega')}Entrega</span><strong>${paraBR(d.entrega)}</strong></div></div></div>
        <section class="card"><h2>Abastecimentos</h2>
          ${d.abastecimentos.length ? `<ul class="lista">${d.abastecimentos.map((a) => `<li><div class="lista__ic lista__ic--ambar">${icone('abastecer')}</div>
            <div class="lista__corpo"><div class="t">${paraBR(a.data)} · ${esc(a.combustivel)}</div>
            <div class="s">${a.litros.toLocaleString('pt-BR')} L a ${reais(a.precoLitro)}</div></div><div class="v">${reais(a.valor)}</div></li>`).join('')}</ul>`
            : '<p class="vazio">Nenhum abastecimento neste mês.</p>'}
        </section>
      </aside>
    </div>`;

  view.querySelector('#ant').addEventListener('click', () => { location.hash = `#/relatorio/${somarMeses(am, -1)}`; });
  view.querySelector('#prox').addEventListener('click', () => { location.hash = `#/relatorio/${somarMeses(am, 1)}`; });

  const ocupado = async (botao, fn) => {
    const texto = botao.innerHTML;
    botao.disabled = true; botao.textContent = 'Gerando…';
    try { await fn(); } catch (e) { if (e?.name !== 'AbortError') { console.error(e); toast('Não foi possível gerar o arquivo.'); } }
    finally { botao.disabled = false; botao.innerHTML = texto; }
  };

  view.querySelectorAll('[data-acao="pdf"]').forEach((b) => b.addEventListener('click', (e) => ocupado(e.currentTarget, async () => baixar((await prontos)[0]))));
  view.querySelectorAll('[data-acao="xlsx"]').forEach((b) => b.addEventListener('click', (e) => ocupado(e.currentTarget, async () => baixar((await prontos)[1]))));
  // Gera os arquivos logo ao abrir a tela: no iPhone, o compartilhar precisa abrir
  // logo após o toque, sem esperar a geração.
  const prontos = Promise.all([gerarPdf(d), gerarPlanilha(d)]);
  prontos.catch(() => {});

  view.querySelectorAll('[data-acao="enviar"]').forEach((b) => b.addEventListener('click', (e) => ocupado(e.currentTarget, async () => {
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
  })));
}

function botoes() {
  return `<button class="btn btn--destaque" data-acao="enviar">${icone('enviar')} Enviar</button>
    <div class="botoes--2" style="display:grid;gap:10px">
      <button class="btn btn--contorno" data-acao="pdf">${icone('pdf')} PDF</button>
      <button class="btn btn--contorno" data-acao="xlsx">${icone('planilha')} Planilha</button></div>`;
}
