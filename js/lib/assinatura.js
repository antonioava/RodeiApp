// Espelho no app da regra do Firestore (o bloqueio de verdade está em firestore.rules).
// Depois de pagoAte, 5 dias de folga; depois disso não registra viagens novas.

const DIA = 86400000;

function paraData(v) {
  if (!v) return null;
  if (typeof v.toDate === 'function') return v.toDate();
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function situacaoAssinatura(perfil, agora = new Date()) {
  const pagoAte = paraData(perfil?.pagoAte);
  if (!pagoAte) return { ativa: false, motivo: 'sem-pagamento' };
  const limite = new Date(pagoAte.getTime() + 6 * DIA); // até o fim do 5º dia após o vencimento
  if (agora < pagoAte) return { ativa: true, emFolga: false, pagoAte, limite };
  if (agora < limite) return { ativa: true, emFolga: true, pagoAte, limite };
  return { ativa: false, motivo: 'vencida', pagoAte, limite };
}
