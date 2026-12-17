import api, { perfil, modoDemo } from '../data/api.js';
import { resumoMes } from '../lib/calc.js';
import { hojeISO, anoMes, somarMeses, nomeMes, dataEntrega, semanaDe, paraBR, deISO } from '../lib/datas.js';
import { reais, km } from '../lib/formato.js';
import { situacaoAssinatura } from '../lib/assinatura.js';
import { esc, icone, aviso, decoEstrada } from '../lib/ui.js';

const DIAS = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'];

function avisoEntrega(p, hoje) {
  const amAtual = anoMes(hoje);
  // Relatório do mês passado vence neste mês; depois disso, o deste mês (no mês que vem).
  let am = somarMeses(amAtual, -1);
  let entrega = dataEntrega(am, p.diaEntrega || 5);
  if (entrega < hoje) { am = amAtual; entrega = dataEntrega(am, p.diaEntrega || 5); }
  const dias = Math.round((deISO(entrega) - deISO(hoje)) / 86400000);
  const quando = dias === 0 ? '<strong>hoje</strong>' : dias === 1 ? '<strong>amanhã</strong>' : `em <strong>${dias} dias</strong> (${paraBR(entrega)})`;
  return aviso(`Entrega do relatório de ${nomeMes(am).split(' de ')[0]}: ${quando}.<br>Toque para gerar e enviar.`,
    { ic: 'entrega', tipo: dias <= 3 ? '' : 'verde', link: `#/relatorio/${am}` });
}

function avisoAssinatura(p) {
  if (modoDemo()) return '';
  const s = situacaoAssinatura(p);
  if (s.ativa && !s.emFolga) return '';
  if (s.ativa) return aviso(`Sua assinatura venceu em ${s.pagoAte.toLocaleDateString('pt-BR')}. Você ainda pode registrar até ${new Date(s.limite.getTime() - 1).toLocaleDateString('pt-BR')}.`, { ic: 'alerta', tipo: 'erro' });
  return aviso('Assinatura inativa: novos registros estão bloqueados. Seus relatórios continuam disponíveis.', { ic: 'cadeado', tipo: 'erro' });
}

export default async function inicio(view, { uid }) {
  const p = perfil();
  const hoje = hojeISO();
  const am = anoMes(hoje);
  const semana = semanaDe(hoje);

  const [doMes, daSemana, ultimas] = await Promise.all([
    api.viagensDoMes(uid, am),
    api.viagensEntre(uid, semana[0], semana[6]),
    api.ultimasViagens(uid, 5),
  ]);
  const r = resumoMes(doMes);
  const diasComRegistro = new Set(daSemana.map((v) => v.data));
  const uteisFeitos = semana.slice(0, 5).filter((d) => diasComRegistro.has(d)).length;

  const andamento = p.viagemEmAndamento;
  const primeiroNome = (p.nome || '').split(' ')[0];

  const mes = nomeMes(am).split(' de ')[0];
  const dataLonga = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }).replace(/^./, (c) => c.toUpperCase());
  const metaSemana = Math.min(uteisFeitos, 5);

  view.innerHTML = `
    <div class="barra-marca so-celular">
      <span class="barra-marca__logo"><img src="assets/icons/icon-192.png" alt="">Rodei</span>
      ${modoDemo() ? '<span class="selo-demo">Demonstração</span>' : ''}
    </div>
    <header class="topo">
      <div class="topo__textos"><p class="sub">${dataLonga}</p>
        <h1>Olá${primeiroNome ? `, ${esc(primeiroNome)}` : ''}!</h1></div>
      ${modoDemo() ? '<span class="selo-demo so-pc">Modo demonstração</span>' : ''}
    </header>
    ${avisoAssinatura(p)}
    ${andamento ? aviso(`<strong>Viagem em andamento</strong><br>${esc(andamento.de)} ${icone('seta')} ${esc(andamento.para)} · toque para registrar a chegada`, { ic: 'carro', tipo: 'andamento', link: '#/chegada' }) : ''}

    <div class="layout">
      <div class="layout__principal">
        <section class="hero">
          ${decoEstrada()}
          <div>
            <p class="hero__rotulo">${icone('carteira')}Para receber em ${mes}</p>
            <div class="hero__valor">${reais(r.total)}</div>
          </div>
          <div class="hero__dados">
            <div class="hero__dado"><strong>${km(r.kmTrabalho)}</strong>a trabalho</div>
            <div class="hero__dado"><strong>${r.viagens}</strong>${r.viagens === 1 ? 'viagem' : 'viagens'}</div>
          </div>
        </section>

        <div class="acoes so-celular">
          ${botoesAcao(andamento)}
        </div>

        <section class="card">
          <div class="card__cabeca"><h2>Últimas viagens</h2><a href="#/relatorio">Ver mês ${icone('avancar')}</a></div>
          ${ultimas.length ? `<ul class="lista">${ultimas.map((v) => `<li>
              <div class="lista__ic">${icone('rota')}</div>
              <div class="lista__corpo"><div class="t">${esc(v.de)} ${icone('seta')} ${esc(v.para)}</div>
              <div class="s">${paraBR(v.data)} · ${km(v.km)}</div></div>
              <div class="v">${reais((v.custoComb || 0) + (v.estacionamento || 0))}</div></li>`).join('')}</ul>`
            : '<p class="vazio">Nenhuma viagem ainda. Toque em <strong>Nova viagem</strong> para começar.</p>'}
        </section>
      </div>

      <aside class="layout__lado">
        <div class="acoes so-pc">
          ${botoesAcao(andamento)}
        </div>
        <section class="card">
          <div class="trofeu">
            <div class="trofeu__icone${uteisFeitos >= 5 ? ' ganhou' : ''}">${icone(uteisFeitos >= 5 ? 'trofeu' : 'alvo')}</div>
            <div class="trofeu__corpo">
              <div class="trofeu__titulo">${diasComRegistro.size} ${diasComRegistro.size === 1 ? 'dia registrado' : 'dias registrados'} nesta semana</div>
              <p class="sub">${uteisFeitos >= 5 ? 'Semana completa. Troféu garantido!' : `Faltam ${5 - metaSemana} ${5 - metaSemana === 1 ? 'dia útil' : 'dias úteis'} para o troféu da semana.`}</p>
            </div>
          </div>
          <div class="trofeu__barra"><span style="width:${(metaSemana / 5) * 100}%"></span></div>
          <div class="trofeu__dias">${semana.map((d, i) => `<div class="trofeu__dia${diasComRegistro.has(d) ? ' ok' : ''}${d === hoje ? ' hoje' : ''}" title="${paraBR(d)}">${DIAS[i]}</div>`).join('')}</div>
        </section>
        ${avisoEntrega(p, hoje)}
      </aside>
    </div>`;
}

function botoesAcao(andamento) {
  return `<a class="acao acao--destaque" href="#/${andamento ? 'chegada' : 'viagem'}">
      <span class="acao__ic">${icone(andamento ? 'chegada' : 'carro')}</span>
      <span>${andamento ? 'Cheguei' : 'Nova viagem'}<small>${andamento ? 'Registrar a chegada' : 'Registrar a saída'}</small></span></a>
    <a class="acao acao--neutra" href="#/abastecimento">
      <span class="acao__ic">${icone('abastecer')}</span>
      <span>Abasteci<small>Valor e litros</small></span></a>`;
}
