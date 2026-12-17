// Cloud Function agendada: lembretes do Rodei via Firebase Cloud Messaging.
// Roda todo dia às 9h (horário de Brasília) e envia, conforme os Ajustes de cada usuária:
//   - 3 dias antes da data de entrega do relatório
//   - no dia da entrega
//   - depois de 2 dias úteis sem nenhum registro de viagem
// Exige o plano Blaze no Firebase (Cloud Scheduler). O custo para uma usuária fica no nível gratuito.
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { logger } from 'firebase-functions';
import { initializeApp } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { getMessaging } from 'firebase-admin/messaging';

initializeApp();
const db = getFirestore();
const FUSO = 'America/Sao_Paulo';

// ---- Datas (mesmas regras de js/lib/datas.js; manter as duas em sincronia) ----
const pad = (n) => String(n).padStart(2, '0');
const hojeBR = () => new Intl.DateTimeFormat('en-CA', { timeZone: FUSO }).format(new Date()); // AAAA-MM-DD
const deISO = (iso) => { const [a, m, d] = iso.split('-').map(Number); return new Date(Date.UTC(a, m - 1, d)); };
const paraISO = (d) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
const somarDias = (iso, n) => { const d = deISO(iso); d.setUTCDate(d.getUTCDate() + n); return paraISO(d); };
const somarMeses = (am, n) => { const [a, m] = am.split('-').map(Number); const d = new Date(Date.UTC(a, m - 1 + n, 1)); return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`; };
const ultimoDiaDoMes = (am) => { const [a, m] = am.split('-').map(Number); return new Date(Date.UTC(a, m, 0)).getUTCDate(); };
const ehDiaUtil = (iso) => { const s = deISO(iso).getUTCDay(); return s !== 0 && s !== 6; };

/** Regra (igual ao app): o relatório do mês `am` é entregue no diaEntrega do mês seguinte. */
const dataEntrega = (am, dia) => { const prox = somarMeses(am, 1); return `${prox}-${pad(Math.min(dia, ultimoDiaDoMes(prox)))}`; };

function diasUteisEntre(isoIni, isoFim) {
  let n = 0;
  for (let d = somarDias(isoIni, 1); d <= isoFim; d = somarDias(d, 1)) if (ehDiaUtil(d)) n++;
  return n;
}

// ---- Montagem dos lembretes de uma usuária ----
async function lembretesDe(uid, perfil, hoje) {
  const conf = perfil.lembretes || {};
  const msgs = [];

  if (perfil.diaEntrega) {
    // Entrega do relatório do mês passado (cai neste mês).
    const entrega = dataEntrega(somarMeses(hoje.slice(0, 7), -1), perfil.diaEntrega);
    if (conf.antesEntrega && somarDias(hoje, 3) === entrega) {
      msgs.push({ titulo: 'Faltam 3 dias para a entrega', corpo: 'Confira suas viagens do mês e gere o relatório no Rodei.', link: './#/relatorio' });
    }
    if (conf.diaEntrega && hoje === entrega) {
      msgs.push({ titulo: 'Hoje é dia de entregar o relatório', corpo: 'Gere o PDF e envie pelo Rodei.', link: './#/relatorio' });
    }
  }

  if (conf.semRegistro && ehDiaUtil(hoje)) {
    const snap = await db.collection(`users/${uid}/viagens`).orderBy('data', 'desc').limit(1).get();
    const ultima = snap.docs[0]?.get('data');
    // Avisa uma vez, no 2º dia útil sem registro (não repete todo dia).
    if (ultima && diasUteisEntre(ultima, hoje) === 2) {
      msgs.push({ titulo: 'Rodou nos últimos dias?', corpo: 'Faz 2 dias úteis sem registro. Use "viagem de outro dia" se anotou no papel.', link: './#/outro-dia' });
    }
  }
  return msgs;
}

async function enviar(uid, tokens, msg) {
  const resp = await getMessaging().sendEachForMulticast({
    tokens,
    data: msg, // data-only: o sw.js monta a notificação
    webpush: { headers: { Urgency: 'high', TTL: String(24 * 3600) } },
  });
  // Remove tokens que não valem mais (app removido da Tela de Início, permissão revogada...)
  const invalidos = resp.responses
    .map((r, i) => (!r.success && ['messaging/registration-token-not-registered', 'messaging/invalid-registration-token'].includes(r.error?.code) ? tokens[i] : null))
    .filter(Boolean);
  if (invalidos.length) await db.doc(`users/${uid}`).update({ fcmTokens: FieldValue.arrayRemove(...invalidos) });
}

export const lembretesDiarios = onSchedule(
  { schedule: 'every day 09:00', timeZone: FUSO, region: 'southamerica-east1' },
  async () => {
    const hoje = hojeBR();
    const usuarias = await db.collection('users').get();
    for (const doc of usuarias.docs) {
      const perfil = doc.data();
      const tokens = perfil.fcmTokens || [];
      if (!tokens.length) continue;
      try {
        for (const msg of await lembretesDe(doc.id, perfil, hoje)) await enviar(doc.id, tokens, msg);
      } catch (e) {
        logger.error('Falha nos lembretes', { uid: doc.id, erro: e.message });
      }
    }
  }
);

// Lembrete diário às 18h, em dias úteis, para quem ligou "Lembrete diário" nos Ajustes.
export const lembreteFimDoDia = onSchedule(
  { schedule: 'every day 18:00', timeZone: FUSO, region: 'southamerica-east1' },
  async () => {
    const hoje = hojeBR();
    if (!ehDiaUtil(hoje)) return;
    const usuarias = await db.collection('users').where('lembretes.diario', '==', true).get();
    for (const doc of usuarias.docs) {
      const tokens = doc.data().fcmTokens || [];
      if (!tokens.length) continue;
      try {
        await enviar(doc.id, tokens, { titulo: 'Anotou o km de hoje?', corpo: 'Leva 10 segundos e garante seu reembolso no fim do mês.', link: './#/viagem' });
      } catch (e) {
        logger.error('Falha no lembrete diário', { uid: doc.id, erro: e.message });
      }
    }
  }
);
