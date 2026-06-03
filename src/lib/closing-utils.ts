import type {
  AppEvent,
  DailyFinancialEntry,
  EventClosing,
  OperationalClosingMode,
  SaleProduct,
} from "@/lib/model";
import { computeEventDurationDays } from "@/lib/event-utils";
import { computeStockSuggestionFromSale } from "@/lib/product-utils";
import {
  computeSaleRow,
  formatCurrency,
  formatPercent,
  getClosingTotal,
  productHistoryKey,
} from "@/lib/sale-utils";

export function emptyDailyFinancial(dayIndex: number): DailyFinancialEntry {
  return {
    dayIndex,
    valorPix: 0,
    valorCartao: 0,
    valorDinheiro: 0,
    despesaAlimentacao: 0,
    despesaTransporte: 0,
    despesaEstacionamento: 0,
    despesaOutros: 0,
  };
}

export function emptyEventClosingFull(eventId: string): EventClosing {
  return {
    eventId,
    modoOperacional: "unico",
    modoFinanceiro: "consolidado",
    valorPix: 0,
    valorCartao: 0,
    valorDinheiro: 0,
    despesaMesaInscricao: 0,
    despesaHospedagem: 0,
    despesaAlimentacao: 0,
    despesaTransporte: 0,
    despesaEstacionamento: 0,
    despesaOutros: 0,
    lancamentosDiarios: [],
    updatedAt: new Date().toISOString(),
  };
}

export function normalizeEventClosingRecord(
  closing: Partial<EventClosing>,
  duracaoDias = 1
): EventClosing {
  const days = Math.max(1, duracaoDias);
  const existingDaily = closing.lancamentosDiarios ?? [];
  const lancamentosDiarios = Array.from({ length: days }, (_, index) => {
    const dayIndex = index + 1;
    const found = existingDaily.find((entry) => entry.dayIndex === dayIndex);
    return found
      ? {
          dayIndex,
          valorPix: Number(found.valorPix ?? 0),
          valorCartao: Number(found.valorCartao ?? 0),
          valorDinheiro: Number(found.valorDinheiro ?? 0),
          despesaAlimentacao: Number(found.despesaAlimentacao ?? 0),
          despesaTransporte: Number(found.despesaTransporte ?? 0),
          despesaEstacionamento: Number(found.despesaEstacionamento ?? 0),
          despesaOutros: Number(found.despesaOutros ?? 0),
        }
      : emptyDailyFinancial(dayIndex);
  });

  return {
    eventId: closing.eventId ?? "",
    modoOperacional: closing.modoOperacional === "diario" ? "diario" : "unico",
    modoFinanceiro: closing.modoFinanceiro === "diario" ? "diario" : "consolidado",
    valorPix: Number(closing.valorPix ?? 0),
    valorCartao: Number(closing.valorCartao ?? 0),
    valorDinheiro: Number(closing.valorDinheiro ?? 0),
    despesaMesaInscricao: Number(closing.despesaMesaInscricao ?? 0),
    despesaHospedagem: Number(closing.despesaHospedagem ?? 0),
    despesaAlimentacao: Number(closing.despesaAlimentacao ?? 0),
    despesaTransporte: Number(closing.despesaTransporte ?? 0),
    despesaEstacionamento: Number(closing.despesaEstacionamento ?? 0),
    despesaOutros: Number(closing.despesaOutros ?? 0),
    lancamentosDiarios,
    updatedAt:
      typeof closing.updatedAt === "string"
        ? closing.updatedAt
        : new Date().toISOString(),
  };
}

export function buildEmptyDayReturns(duracaoDias: number) {
  return Array.from({ length: Math.max(1, duracaoDias) }, (_, index) => ({
    dayIndex: index + 1,
    quantidadeRetornada: 0,
    esgotado: false,
  }));
}

export function computeSaleRowForClosing(
  product: SaleProduct,
  modoOperacional: OperationalClosingMode
) {
  if (modoOperacional === "diario" && product.retornosPorDia?.length) {
    const anyEsgotado =
      product.esgotado || product.retornosPorDia.some((day) => day.esgotado);
    if (anyEsgotado) {
      return {
        quantidadeRetornada: 0,
        quantidadeVendida: product.quantidadeLevada,
        taxaVenda:
          product.quantidadeLevada > 0
            ? 100
            : 0,
      };
    }
    const quantidadeRetornada = product.retornosPorDia.reduce(
      (sum, day) => sum + Math.max(0, day.quantidadeRetornada),
      0
    );
    const quantidadeVendida = Math.max(
      0,
      product.quantidadeLevada - quantidadeRetornada
    );
    const taxaVenda =
      product.quantidadeLevada > 0
        ? (quantidadeVendida / product.quantidadeLevada) * 100
        : 0;
    return { quantidadeRetornada, quantidadeVendida, taxaVenda };
  }
  return computeSaleRow(product);
}

export function getFinancialTotals(
  closing: EventClosing,
  duracaoDias: number,
  custosProducaoTotal = 0
) {
  const days = Math.max(1, duracaoDias);
  const fixas =
    Number(closing.despesaMesaInscricao ?? 0) +
    Number(closing.despesaHospedagem ?? 0);

  let receita = 0;
  let variaveis = 0;

  if (closing.modoFinanceiro === "diario" && closing.lancamentosDiarios?.length) {
    closing.lancamentosDiarios.forEach((entry) => {
      receita +=
        Number(entry.valorPix ?? 0) +
        Number(entry.valorCartao ?? 0) +
        Number(entry.valorDinheiro ?? 0);
      variaveis +=
        Number(entry.despesaAlimentacao ?? 0) +
        Number(entry.despesaTransporte ?? 0) +
        Number(entry.despesaEstacionamento ?? 0) +
        Number(entry.despesaOutros ?? 0);
    });
  } else {
    receita = getClosingTotal(closing);
    variaveis =
      Number(closing.despesaAlimentacao ?? 0) +
      Number(closing.despesaTransporte ?? 0) +
      Number(closing.despesaEstacionamento ?? 0) +
      Number(closing.despesaOutros ?? 0);
  }

  const custosProducao = Math.max(0, Number(custosProducaoTotal ?? 0));
  const despesasEvento = fixas + variaveis;
  const despesasTotais = despesasEvento + custosProducao;
  const lucroLiquido = receita - despesasTotais;

  return {
    receitaTotal: receita,
    despesasFixas: fixas,
    despesasVariaveis: variaveis,
    despesasEvento,
    custosProducao,
    despesasTotais,
    lucroLiquido,
    receitaPorDia: receita / days,
    lucroPorDia: lucroLiquido / days,
  };
}

export type OperationalSummary = {
  quantidadeTotalLevada: number;
  quantidadeTotalVendida: number;
  quantidadeTotalRetornada: number;
  produtosEsgotados: string;
  taxaMediaVenda: number;
};

export function computeOperationalSummary(
  products: SaleProduct[],
  modoOperacional: OperationalClosingMode
): OperationalSummary {
  if (products.length === 0) {
    return {
      quantidadeTotalLevada: 0,
      quantidadeTotalVendida: 0,
      quantidadeTotalRetornada: 0,
      produtosEsgotados: "—",
      taxaMediaVenda: 0,
    };
  }

  let quantidadeTotalLevada = 0;
  let quantidadeTotalVendida = 0;
  let quantidadeTotalRetornada = 0;
  const esgotados: string[] = [];
  const taxas: number[] = [];

  products.forEach((product) => {
    const row = computeSaleRowForClosing(product, modoOperacional);
    quantidadeTotalLevada += product.quantidadeLevada;
    quantidadeTotalVendida += row.quantidadeVendida;
    quantidadeTotalRetornada += row.quantidadeRetornada;
    if (product.quantidadeLevada > 0) taxas.push(row.taxaVenda);
    const esgotado =
      product.esgotado ||
      (product.retornosPorDia?.some((day) => day.esgotado) ?? false);
    if (esgotado) esgotados.push(product.nome);
  });

  return {
    quantidadeTotalLevada,
    quantidadeTotalVendida,
    quantidadeTotalRetornada,
    produtosEsgotados: esgotados.length > 0 ? esgotados.join(", ") : "—",
    taxaMediaVenda:
      taxas.length > 0 ? taxas.reduce((sum, rate) => sum + rate, 0) / taxas.length : 0,
  };
}

export type StockSuggestion = {
  id: string;
  nome: string;
  quantidadeLevada: number;
  quantidadeVendida: number;
  mediaVendidaPorDia: number;
  sugestaoProximoEvento: number;
  ultimoEvento: string;
};

export function buildStockSuggestions(
  saleProducts: SaleProduct[],
  events: AppEvent[],
  currentEventId: string | null
): StockSuggestion[] {
  const activeEvent = events.find((event) => event.id === currentEventId) ?? null;
  const nextDuration =
    activeEvent?.duracaoDias ??
    (activeEvent
      ? computeEventDurationDays(activeEvent.dataInicioISO, activeEvent.dataFimISO)
      : 1);
  const eventById = new Map(events.map((event) => [event.id, event]));
  const latestByKey = new Map<
    string,
    { product: SaleProduct; event: AppEvent }
  >();

  saleProducts.forEach((product) => {
    if (!product.eventId || product.eventId === currentEventId) return;
    const event = eventById.get(product.eventId);
    if (!event) return;
    const key = productHistoryKey(product);
    const existing = latestByKey.get(key);
    if (!existing || event.dataFimISO > existing.event.dataFimISO) {
      latestByKey.set(key, { product, event });
    }
  });

  const suggestions: StockSuggestion[] = [];

  latestByKey.forEach(({ product, event }, key) => {
    const row = computeSaleRow(product);
    if (row.quantidadeVendida <= 0) return;

    const duracao =
      event.duracaoDias ||
      computeEventDurationDays(event.dataInicioISO, event.dataFimISO);
    const { mediaVendidaPorDia, sugestaoProximoEvento } = computeStockSuggestionFromSale(
      row.quantidadeVendida,
      duracao,
      nextDuration
    );

    suggestions.push({
      id: key,
      nome: product.nome,
      quantidadeLevada: product.quantidadeLevada,
      quantidadeVendida: row.quantidadeVendida,
      mediaVendidaPorDia,
      sugestaoProximoEvento,
      ultimoEvento: event.titulo,
    });
  });

  return suggestions.sort((a, b) => a.nome.localeCompare(b.nome));
}

export type ExtendedHistoryInsight = {
  label: string;
  value: string;
};

export function buildExtendedHistoryInsights(
  events: AppEvent[],
  saleProducts: SaleProduct[],
  eventClosings: EventClosing[]
) {
  const eventById = new Map(events.map((event) => [event.id, event]));
  const profits: number[] = [];
  const revenues: number[] = [];
  const dailySalesRates: number[] = [];
  const soldByProduct = new Map<string, { nome: string; total: number }>();
  const esgotadoByProduct = new Map<string, { nome: string; count: number }>();

  eventClosings.forEach((closing) => {
    const event = eventById.get(closing.eventId);
    if (!event) return;
    const products = saleProducts.filter((product) => product.eventId === closing.eventId);
    if (products.length === 0 && getClosingTotal(closing) === 0) return;

    const duracao =
      event.duracaoDias ||
      computeEventDurationDays(event.dataInicioISO, event.dataFimISO);
    const financial = getFinancialTotals(closing, duracao, 0);
    revenues.push(financial.receitaTotal);
    profits.push(financial.lucroLiquido);

    products.forEach((product) => {
      const row = computeSaleRowForClosing(product, closing.modoOperacional);
      const key = productHistoryKey(product);
      const sold = soldByProduct.get(key) ?? { nome: product.nome, total: 0 };
      sold.total += row.quantidadeVendida;
      soldByProduct.set(key, sold);
      if (product.esgotado || product.retornosPorDia?.some((day) => day.esgotado)) {
        const esgotado = esgotadoByProduct.get(key) ?? { nome: product.nome, count: 0 };
        esgotado.count += 1;
        esgotadoByProduct.set(key, esgotado);
      }
      if (duracao > 0 && row.quantidadeVendida > 0) {
        dailySalesRates.push(row.quantidadeVendida / duracao);
      }
    });
  });

  const topSold = [...soldByProduct.values()].sort((a, b) => b.total - a.total)[0];
  const topEsgotado = [...esgotadoByProduct.values()].sort((a, b) => b.count - a.count)[0];
  const avgRevenue =
    revenues.length > 0 ? revenues.reduce((sum, value) => sum + value, 0) / revenues.length : 0;
  const avgProfit =
    profits.length > 0 ? profits.reduce((sum, value) => sum + value, 0) / profits.length : 0;
  const avgDailySales =
    dailySalesRates.length > 0
      ? dailySalesRates.reduce((sum, value) => sum + value, 0) / dailySalesRates.length
      : 0;

  const insights: ExtendedHistoryInsight[] = [
    {
      label: "Produto mais vendido (histórico)",
      value: topSold && topSold.total > 0 ? `${topSold.nome} (${topSold.total} un.)` : "—",
    },
    {
      label: "Produto mais frequentemente esgotado",
      value:
        topEsgotado && topEsgotado.count > 0
          ? `${topEsgotado.nome} (${topEsgotado.count}×)`
          : "—",
    },
    {
      label: "Receita média por evento",
      value: avgRevenue > 0 ? formatCurrency(avgRevenue) : "—",
    },
    {
      label: "Lucro médio por evento",
      value: profits.length > 0 ? formatCurrency(avgProfit) : "—",
    },
    {
      label: "Lucro médio por dia (eventos fechados)",
      value: (() => {
        let sum = 0;
        let count = 0;
        eventClosings.forEach((closing) => {
          const event = eventById.get(closing.eventId);
          if (!event) return;
          const duracao =
            event.duracaoDias ||
            computeEventDurationDays(event.dataInicioISO, event.dataFimISO);
          sum += getFinancialTotals(closing, duracao, 0).lucroPorDia;
          count += 1;
        });
        return count > 0 ? formatCurrency(sum / count) : "—";
      })(),
    },
    {
      label: "Média de vendas por dia (produtos)",
      value: avgDailySales > 0 ? `${avgDailySales.toFixed(1)} un./dia` : "—",
    },
  ];

  return insights;
}

export { formatCurrency, formatPercent };
