// Regras de cálculo do Rodei. Funções puras, sem Firebase, para facilitar testes.

const arred = (n, casas = 2) => Math.round((n + Number.EPSILON) * 10 ** casas) / 10 ** casas;

/** Km rodados entre a saída e a chegada. */
export function kmRodados(kmIni, kmFim) {
  const km = Number(kmFim) - Number(kmIni);
  if (!Number.isFinite(km) || km < 0) throw new Error('O km de chegada precisa ser maior que o de saída.');
  return km;
}

/**
 * Uso pessoal: se ela corrigir o km de saída para MAIS do que o último km registrado,
 * a diferença foi rodada fora do trabalho e fica fora do reembolso.
 */
export function kmPessoal(ultimoKmRegistrado, kmSaida) {
  if (ultimoKmRegistrado == null) return 0;
  return Math.max(0, Number(kmSaida) - Number(ultimoKmRegistrado));
}

/** Litros gastos = km ÷ consumo (km/l). */
export const litrosGastos = (km, kml) => (kml > 0 ? km / kml : 0);

/** Custo do combustível = litros × preço do litro. */
export const custoCombustivel = (km, kml, precoLitro) => arred(litrosGastos(km, kml) * precoLitro);

/** "Essa viagem vai te render R$ X" = combustível + estacionamento. */
export const totalViagem = (custoComb, estacionamento = 0) => arred((custoComb || 0) + (estacionamento || 0));

/**
 * Abastecimento: ela preenche dois de (valor, precoLitro, litros) e o app calcula o terceiro.
 * Retorna o objeto completo, ou lança erro se faltar informação.
 */
export function completarAbastecimento({ valor, precoLitro, litros }) {
  const tem = (v) => v != null && v !== '' && Number(v) > 0;
  if (tem(valor) && tem(precoLitro) && !tem(litros)) litros = valor / precoLitro;
  else if (tem(valor) && tem(litros) && !tem(precoLitro)) precoLitro = valor / litros;
  else if (tem(precoLitro) && tem(litros) && !tem(valor)) valor = precoLitro * litros;
  else if (!(tem(valor) && tem(precoLitro) && tem(litros))) {
    throw new Error('Preencha dois dos três: valor pago, preço do litro ou litros.');
  }
  return { valor: arred(Number(valor)), precoLitro: arred(Number(precoLitro), 3), litros: arred(Number(litros), 3) };
}

/**
 * Consumo médio (km/l) pelo método "tanque cheio": os litros do abastecimento N
 * cobrem os km rodados desde o abastecimento N-1. Precisa de pelo menos 2 abastecimentos.
 */
export function consumoMedio(abastecimentos) {
  const lista = abastecimentos
    .filter((a) => a.kmPainel > 0 && a.litros > 0)
    .sort((a, b) => a.kmPainel - b.kmPainel);
  if (lista.length < 2) return null;
  const km = lista.at(-1).kmPainel - lista[0].kmPainel;
  const litros = lista.slice(1).reduce((s, a) => s + a.litros, 0);
  return litros > 0 ? arred(km / litros, 1) : null;
}

/** Parâmetros vigentes: usa os abastecimentos quando existem, senão os padrões dos Ajustes. */
export function parametrosVigentes(usuario, abastecimentos) {
  const ordenados = [...abastecimentos].sort((a, b) => (a.data < b.data ? -1 : 1));
  const ultimo = ordenados.at(-1);
  return {
    kml: consumoMedio(abastecimentos) ?? usuario.kmlPadrao,
    precoLitro: ultimo?.precoLitro ?? usuario.precoPadrao,
  };
}

/** Resumo do mês para o Início e o Relatório. */
export function resumoMes(viagens) {
  const r = viagens.reduce(
    (s, v) => {
      s.kmTrabalho += v.km || 0;
      s.kmPessoal += v.kmPessoal || 0;
      s.combustivel += v.custoComb || 0;
      s.estacionamento += v.estacionamento || 0;
      s.dias.add(v.data);
      return s;
    },
    { kmTrabalho: 0, kmPessoal: 0, combustivel: 0, estacionamento: 0, dias: new Set() }
  );
  return {
    viagens: viagens.length,
    kmTrabalho: r.kmTrabalho,
    kmPessoal: r.kmPessoal,
    combustivel: arred(r.combustivel),
    estacionamento: arred(r.estacionamento),
    total: arred(r.combustivel + r.estacionamento),
    diasRegistrados: r.dias.size,
  };
}
