import api, { perfil, modoDemo } from '../data/api.js';
import { lerNumero } from '../lib/formato.js';
import { situacaoAssinatura } from '../lib/assinatura.js';
import { esc, toast, topo, icone, aviso } from '../lib/ui.js';

const num = (v) => (v == null ? '' : String(v).replace('.', ','));

export default function ajustes(view, { uid, sair }) {
  const p = perfil();
  const l = p.lembretes || {};
  const s = situacaoAssinatura(p);
  const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

  view.innerHTML = `${topo('Ajustes', '', 'Seus dados, o carro, o relatório e os lembretes.')}
    <form id="f" autocomplete="off">
      <div class="grade-ajustes">
      <section class="card"><h2>${icone('carro')} Você e o carro</h2>
        <label class="campo"><span>Seu nome</span><input name="nome" value="${esc(p.nome)}" autocomplete="name"></label>
        <div class="grade-2">
          <label class="campo"><span>Veículo</span><input name="modelo" value="${esc(p.carro?.modelo)}" placeholder="Ex.: Fiat Argo"></label>
          <label class="campo"><span>Placa</span><input name="placa" value="${esc(p.carro?.placa)}" style="text-transform:uppercase"></label>
        </div>
        <div class="grade-2">
          <label class="campo"><span>Consumo (km/l)</span><input name="kmlPadrao" inputmode="decimal" value="${num(p.kmlPadrao)}"></label>
          <label class="campo"><span>Preço (R$/L)</span><input name="precoPadrao" inputmode="decimal" value="${num(p.precoPadrao)}"></label>
        </div>
        <p class="sub">Valores padrão, usados até você registrar abastecimentos.</p>
      </section>

      <section class="card"><h2>${icone('relatorio')} Relatório</h2>
        <label class="campo"><span>Título do relatório</span><input name="tituloRelatorio" value="${esc(p.tituloRelatorio)}"></label>
        <div class="grade-2">
          <label class="campo"><span>Dia de entrega</span><input name="diaEntrega" inputmode="numeric" pattern="[0-9]*" value="${p.diaEntrega ?? 5}">
            <small>do mês seguinte</small></label>
          <label class="campo"><span>Enviar para</span><input name="enviarPara" value="${esc(p.enviarPara)}" placeholder="Ex.: financeiro"></label>
        </div>
      </section>

      <section class="card"><h2>${icone('sino')} Lembretes</h2>
        <label class="interruptor"><span>3 dias antes da entrega</span><input type="checkbox" name="antesEntrega" ${l.antesEntrega !== false ? 'checked' : ''}></label>
        <label class="interruptor"><span>No dia da entrega</span><input type="checkbox" name="diaEntregaLembrete" ${l.diaEntrega !== false ? 'checked' : ''}></label>
        <label class="interruptor"><span>Após 2 dias úteis sem registro</span><input type="checkbox" name="semRegistro" ${l.semRegistro !== false ? 'checked' : ''}></label>
        <div style="margin-top:12px">${standalone ? '' : aviso('No iPhone, os lembretes só funcionam com o Rodei na Tela de Início: no Safari, toque em Compartilhar e depois em <strong>Adicionar à Tela de Início</strong>.', { ic: 'info' })}</div>
        <button type="button" class="btn btn--secundario" id="ativar">${icone('sino')} Ativar notificações neste celular</button>
      </section>
      </div>

      <div class="barra-salvar"><button class="btn" type="submit">Salvar ajustes</button></div>
    </form>

    <section class="card conta">
      ${modoDemo() ? '<p class="sub" style="margin-top:0">Você está no modo demonstração.</p>'
        : `<p class="sub" style="margin-top:0">Assinatura: ${s.pagoAte ? `paga até ${s.pagoAte.toLocaleDateString('pt-BR')}` : 'aguardando confirmação do pagamento'}</p>`}
      ${modoDemo() ? `<button class="btn btn--fantasma" id="reiniciar">${icone('recomecar')} Recomeçar dados de exemplo</button>` : ''}
      <button class="btn btn--perigo" id="sair">${icone('sair')} ${modoDemo() ? 'Sair da demonstração' : 'Sair da conta'}</button>
    </section>`;

  const f = view.querySelector('#f');
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    const dia = Math.min(31, Math.max(1, lerNumero(f.diaEntrega.value) || 5));
    api.salvarAjustes(uid, {
      nome: f.nome.value.trim(),
      carro: { modelo: f.modelo.value.trim(), placa: f.placa.value.trim().toUpperCase() },
      kmlPadrao: lerNumero(f.kmlPadrao.value) || p.kmlPadrao,
      precoPadrao: lerNumero(f.precoPadrao.value) || p.precoPadrao,
      tituloRelatorio: f.tituloRelatorio.value.trim() || 'Relatório de quilometragem',
      diaEntrega: dia,
      enviarPara: f.enviarPara.value.trim(),
      lembretes: { antesEntrega: f.antesEntrega.checked, diaEntrega: f.diaEntregaLembrete.checked, semRegistro: f.semRegistro.checked },
    });
    toast('Ajustes salvos!');
  });

  view.querySelector('#ativar').addEventListener('click', async () => {
    if (modoDemo()) { toast('No modo demonstração as notificações ficam desligadas.'); return; }
    try {
      const { ativarLembretes } = await import('../notifications/push.js');
      await ativarLembretes(uid);
      toast('Notificações ativadas!');
    } catch (e) { toast(e.message || 'Não foi possível ativar as notificações.', 4000); }
  });

  view.querySelector('#reiniciar')?.addEventListener('click', async () => {
    const { reiniciarDemo } = await import('../data/demo.js');
    reiniciarDemo();
    location.hash = '#/inicio';
    location.reload();
  });
  view.querySelector('#sair').addEventListener('click', sair);
}
