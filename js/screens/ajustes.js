import api, { perfil, modoDemo } from '../data/api.js';
import { lerNumero, reais, kml as fmtKml } from '../lib/formato.js';
import { situacaoAssinatura } from '../lib/assinatura.js';
import { esc, toast, topo, icone, folha } from '../lib/ui.js';

/** "Gestor · WhatsApp" vira "pro seu gestor"; "Carla · E-mail" vira "pra Carla". */
function destinoAviso(enviarPara = '') {
  const quem = enviarPara.split('·')[0].trim();
  if (!quem || /^gestor(a)?$/i.test(quem)) return `pr${/a$/i.test(quem) ? 'a sua' : 'o seu'} ${(quem || 'gestor').toLowerCase()}`;
  return `pra ${esc(quem)}`;
}

const LEMBRETES = [
  ['antesEntrega', '3 dias antes da entrega', 'Pra dar tempo de conferir'],
  ['diaEntrega', 'No dia da entrega', 'Às 9h da manhã'],
  ['semRegistro', 'Se eu esquecer de registrar', 'Depois de 2 dias úteis sem viagem'],
  ['diario', 'Lembrete diário', 'Às 18h, pra anotar o km do dia'],
];

const linha = (chave, ic, nome, valor, destaque = false) => `<button type="button" class="linha" data-editar="${chave}">
  ${icone(ic)}<span class="linha__nome">${nome}</span><span class="linha__valor${destaque ? ' linha__valor--destaque' : ''}">${valor}</span>${icone('avancar', 'seta-dir')}</button>`;

export default function ajustes(view, { uid, sair }) {
  const p = perfil();
  const l = { antesEntrega: true, diaEntrega: true, semRegistro: true, diario: false, ...(p.lembretes || {}) };
  const s = situacaoAssinatura(p);
  const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const vazio = '<span style="color:var(--texto-fraco)">Definir</span>';

  view.innerHTML = `${topo('Ajustes')}
    <div class="colunas">
      <div>
        <div class="notificacao"><img src="assets/icons/icon-192.png" alt="">
          <div class="notificacao__corpo"><header>Rodei <span>agora</span></header>
            <strong>Seu relatório tá pronto!</strong><p>Entrega dia ${p.diaEntrega || 5}. Toque pra conferir e mandar ${destinoAviso(p.enviarPara)}.</p></div></div>

        <div class="secao"><p class="rotulo">Relatório</p><div class="linhas">
          ${linha('tituloRelatorio', 'relatorio', 'Título', esc(p.tituloRelatorio) || vazio)}
          ${linha('diaEntrega', 'calendario', 'Dia de entregar', `Todo dia ${p.diaEntrega || 5}`, true)}
          ${linha('enviarPara', 'usuario', 'Enviar para', esc(p.enviarPara) || vazio)}
        </div></div>

        <div class="secao"><p class="rotulo">Me avise</p><div class="linhas">
          ${LEMBRETES.map(([k, t, sub]) => `<label class="linha"><span class="linha__textos"><strong>${t}</strong><span>${sub}</span></span>
            <input type="checkbox" class="interruptor" data-lembrete="${k}" ${l[k] ? 'checked' : ''}></label>`).join('')}
        </div>
        ${standalone ? '' : '<p class="sub" style="margin:10px 4px 0">No iPhone, os avisos só chegam com o Rodei na Tela de Início: no Safari, toque em Compartilhar e depois em <strong>Adicionar à Tela de Início</strong>.</p>'}
        <button type="button" class="btn btn--claro" id="ativar" style="margin-top:12px">${icone('sino')} Ativar avisos neste aparelho</button>
        </div>
      </div>
      <div class="lateral">
        <div class="secao"><p class="rotulo">Você e o carro</p><div class="linhas">
          ${linha('nome', 'usuario', 'Nome', esc(p.nome) || vazio)}
          ${linha('modelo', 'carro', 'Veículo', esc(p.carro?.modelo) || vazio)}
          ${linha('placa', 'carro', 'Placa', esc(p.carro?.placa) || vazio)}
          ${linha('kmlPadrao', 'painel', 'Consumo padrão', fmtKml(p.kmlPadrao))}
          ${linha('precoPadrao', 'abastecer', 'Preço padrão', `${reais(p.precoPadrao)}/L`)}
        </div><p class="sub" style="margin:8px 4px 0">Consumo e preço padrão valem até você registrar abastecimentos.</p></div>

        <div class="secao"><p class="rotulo">Conta</p><div class="linhas">
          ${modoDemo() ? `<button type="button" class="linha" id="zerar">${icone('lixo')}<span class="linha__nome">Zerar tudo e testar com meus dados</span></button>
          <button type="button" class="linha" id="reiniciar">${icone('recomecar')}<span class="linha__nome">Voltar aos dados de exemplo</span></button>`
            : `<div class="linha">${icone('carteira')}<span class="linha__nome">Assinatura</span><span class="linha__valor">${s.pagoAte ? `paga até ${s.pagoAte.toLocaleDateString('pt-BR')}` : 'aguardando pagamento'}</span></div>`}
          <button type="button" class="linha linha--perigo" id="sair">${icone('sair')}<span class="linha__nome">${modoDemo() ? 'Sair da demonstração' : 'Sair da conta'}</span></button>
        </div></div>
      </div>
    </div>`;

  const recarregar = () => window.dispatchEvent(new HashChangeEvent('hashchange'));
  const EDITAR = {
    nome: { titulo: 'Seu nome', campo: { valor: p.nome, placeholder: 'Nome completo' }, salvar: (v) => ({ nome: v }) },
    modelo: { titulo: 'Veículo', campo: { valor: p.carro?.modelo, placeholder: 'Ex.: Onix 1.0' }, salvar: (v) => ({ carro: { ...p.carro, modelo: v } }) },
    placa: { titulo: 'Placa', campo: { valor: p.carro?.placa, placeholder: 'ABC-1D23' }, salvar: (v) => ({ carro: { ...p.carro, placa: v.toUpperCase() } }) },
    kmlPadrao: { titulo: 'Consumo padrão (km/l)', sub: 'Usado até você registrar 2 abastecimentos.', campo: { valor: String(p.kmlPadrao ?? '').replace('.', ','), inputmode: 'decimal' }, salvar: (v) => (lerNumero(v) > 0 ? { kmlPadrao: lerNumero(v) } : null) },
    precoPadrao: { titulo: 'Preço padrão do litro (R$)', sub: 'Usado até você registrar o primeiro abastecimento.', campo: { valor: String(p.precoPadrao ?? '').replace('.', ','), inputmode: 'decimal' }, salvar: (v) => (lerNumero(v) > 0 ? { precoPadrao: lerNumero(v) } : null) },
    tituloRelatorio: { titulo: 'Título do relatório', sub: 'Aparece no topo do PDF.', campo: { valor: p.tituloRelatorio }, salvar: (v) => ({ tituloRelatorio: v || 'Controle de Quilometragem' }) },
    diaEntrega: { titulo: 'Dia de entregar', sub: 'O relatório de cada mês é entregue nesse dia do mês seguinte.', campo: { valor: p.diaEntrega || 5, inputmode: 'numeric' }, salvar: (v) => { const n = Math.round(lerNumero(v)); return n >= 1 && n <= 31 ? { diaEntrega: n } : null; } },
    enviarPara: { titulo: 'Enviar para', sub: 'Quem recebe o relatório (nome, WhatsApp ou e-mail).', campo: { valor: p.enviarPara, placeholder: 'Ex.: Gestor · WhatsApp' }, salvar: (v) => ({ enviarPara: v }) },
  };

  const raiz = view.querySelector('.colunas');
  raiz.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-editar]');
    if (!b) return;
    const cfg = EDITAR[b.dataset.editar];
    const r = await folha({ titulo: cfg.titulo, sub: cfg.sub, campos: [{ nome: 'v', rotulo: cfg.titulo, ...cfg.campo }] });
    if (!r) return;
    const campos = cfg.salvar(r.v);
    if (!campos) { toast('Valor inválido.'); return; }
    api.salvarAjustes(uid, campos);
    toast('Salvo!');
    recarregar();
  });

  raiz.addEventListener('change', (e) => {
    const k = e.target.dataset.lembrete;
    if (!k) return;
    api.salvarAjustes(uid, { lembretes: { ...l, ...(perfil().lembretes || {}), [k]: e.target.checked } });
  });

  view.querySelector('#ativar').addEventListener('click', async () => {
    if (modoDemo()) { toast('Na demonstração os avisos ficam desligados.'); return; }
    try {
      const { ativarLembretes } = await import('../notifications/push.js');
      await ativarLembretes(uid);
      toast('Avisos ativados neste aparelho!');
    } catch (err) { toast(err.message || 'Não foi possível ativar os avisos.', 4000); }
  });

  view.querySelector('#zerar')?.addEventListener('click', async () => {
    const ok = await folha({ titulo: 'Zerar tudo?', sub: 'Apaga as viagens, abastecimentos e dados de exemplo para você testar com os seus. Fica só neste aparelho.', ok: 'Zerar tudo', perigo: true });
    if (!ok) return;
    const { zerarDemo } = await import('../data/demo.js');
    zerarDemo();
    location.hash = '#/ajustes';
    location.reload();
  });

  view.querySelector('#reiniciar')?.addEventListener('click', async () => {
    if (!confirm('Apagar as mudanças e voltar aos dados de exemplo?')) return;
    const { reiniciarDemo } = await import('../data/demo.js');
    reiniciarDemo();
    location.hash = '#/inicio';
    location.reload();
  });
  view.querySelector('#sair').addEventListener('click', sair);
}
