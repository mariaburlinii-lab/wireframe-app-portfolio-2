import type { AppEvent, AppTag, EventClosing, SaleProduct } from "@/lib/model";
import { getCategoryById } from "@/lib/categories";

export function getSaleCategory(
  categoryId: SaleProduct["categoriaId"],
  productCategories: AppTag[]
) {
  const category = getCategoryById(productCategories, categoryId, "Sem tipo");
  return { id: category.id, label: category.nome, color: category.color };
}

export function getSaleProductsForEvent(products: SaleProduct[], eventId: string | null) {
  if (!eventId) return [];
  return products.filter((product) => product.eventId === eventId);
}

export function productHistoryKey(product: Pick<SaleProduct, "nome" | "categoriaId">) {
  return `${product.nome.trim().toLowerCase()}::${product.categoriaId}`;
}

export function computeSaleRow(product: SaleProduct) {
  const quantidadeRetornada = product.esgotado ? 0 : product.quantidadeRetornada;
  const quantidadeVendida = product.esgotado
    ? product.quantidadeLevada
    : Math.max(0, product.quantidadeLevada - quantidadeRetornada);
  const taxaVenda =
    product.quantidadeLevada > 0
      ? (quantidadeVendida / product.quantidadeLevada) * 100
      : 0;
  return { quantidadeRetornada, quantidadeVendida, taxaVenda };
}

export function getClosingTotal(closing: Pick<EventClosing, "valorPix" | "valorCartao" | "valorDinheiro">) {
  return (
    Number(closing.valorPix ?? 0) +
    Number(closing.valorCartao ?? 0) +
    Number(closing.valorDinheiro ?? 0)
  );
}

export function getEventClosing(
  closings: EventClosing[],
  eventId: string | null
): EventClosing | null {
  if (!eventId) return null;
  return closings.find((closing) => closing.eventId === eventId) ?? null;
}

export function emptyEventClosing(eventId: string): EventClosing {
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

export type EventSaleSummary = {
  totalArrecadado: number;
  totalProdutosVendidos: number;
  produtoMaisVendido: string;
  produtosEsgotados: string;
  quantidadeTotalLevada: number;
  quantidadeTotalRetornada: number;
  taxaMediaVendaEstoque: number;
};

export function computeEventSaleSummary(
  products: SaleProduct[],
  closing: EventClosing | null
): EventSaleSummary {
  const empty: EventSaleSummary = {
    totalArrecadado: closing ? getClosingTotal(closing) : 0,
    totalProdutosVendidos: 0,
    produtoMaisVendido: "—",
    produtosEsgotados: "—",
    quantidadeTotalLevada: 0,
    quantidadeTotalRetornada: 0,
    taxaMediaVendaEstoque: 0,
  };

  if (products.length === 0) return empty;

  let totalProdutosVendidos = 0;
  let quantidadeTotalLevada = 0;
  let quantidadeTotalRetornada = 0;
  let topNome = "—";
  let topVendida = -1;
  const esgotados: string[] = [];
  const taxas: number[] = [];

  products.forEach((product) => {
    const row = computeSaleRow(product);
    totalProdutosVendidos += row.quantidadeVendida;
    quantidadeTotalLevada += product.quantidadeLevada;
    quantidadeTotalRetornada += row.quantidadeRetornada;
    if (product.quantidadeLevada > 0) taxas.push(row.taxaVenda);
    if (product.esgotado) esgotados.push(product.nome);
    if (row.quantidadeVendida > topVendida) {
      topVendida = row.quantidadeVendida;
      topNome = product.nome;
    }
  });

  return {
    totalArrecadado: closing ? getClosingTotal(closing) : 0,
    totalProdutosVendidos,
    produtoMaisVendido: topVendida > 0 ? topNome : "—",
    produtosEsgotados: esgotados.length > 0 ? esgotados.join(", ") : "—",
    quantidadeTotalLevada,
    quantidadeTotalRetornada,
    taxaMediaVendaEstoque:
      taxas.length > 0 ? taxas.reduce((sum, rate) => sum + rate, 0) / taxas.length : 0,
  };
}

export type EventHistoryEntry = {
  eventId: string;
  eventTitle: string;
  eventDate: string;
  totalArrecadado: number;
  totalVendidos: number;
  produtoCount: number;
  taxaMediaEstoque: number;
};

export function buildEventHistory(
  events: AppEvent[],
  saleProducts: SaleProduct[],
  eventClosings: EventClosing[]
): EventHistoryEntry[] {
  return events
    .map((event) => {
      const products = getSaleProductsForEvent(saleProducts, event.id);
      const closing = getEventClosing(eventClosings, event.id);
      const summary = computeEventSaleSummary(products, closing);
      if (products.length === 0 && !closing) return null;
      return {
        eventId: event.id,
        eventTitle: event.titulo,
        eventDate: event.dataFimISO,
        totalArrecadado: summary.totalArrecadado,
        totalVendidos: summary.totalProdutosVendidos,
        produtoCount: products.length,
        taxaMediaEstoque: summary.taxaMediaVendaEstoque,
      };
    })
    .filter((entry): entry is EventHistoryEntry => entry !== null)
    .sort((a, b) => b.eventDate.localeCompare(a.eventDate));
}

export type SaleSuggestion = {
  id: string;
  produto: string;
  texto: string;
};

export function buildSaleSuggestions(
  saleProducts: SaleProduct[],
  currentEventId: string | null
): SaleSuggestion[] {
  const suggestions: SaleSuggestion[] = [];
  const seen = new Set<string>();

  type ProductStats = {
    nome: string;
    appearances: number;
    esgotadoCount: number;
    taxas: number[];
  };

  const stats = new Map<string, ProductStats>();

  saleProducts.forEach((product) => {
    if (product.eventId === currentEventId) return;
    const key = productHistoryKey(product);
    const row = computeSaleRow(product);
    const entry = stats.get(key) ?? {
      nome: product.nome,
      appearances: 0,
      esgotadoCount: 0,
      taxas: [],
    };
    entry.appearances += 1;
    if (product.esgotado) entry.esgotadoCount += 1;
    if (product.quantidadeLevada > 0) entry.taxas.push(row.taxaVenda);
    stats.set(key, entry);
  });

  stats.forEach((entry, key) => {
    if (seen.has(key)) return;
    const avgTaxa =
      entry.taxas.length > 0
        ? entry.taxas.reduce((sum, rate) => sum + rate, 0) / entry.taxas.length
        : 0;
    const maxTaxa = entry.taxas.length > 0 ? Math.max(...entry.taxas) : 0;

    if (entry.esgotadoCount >= 2) {
      suggestions.push({
        id: `${key}-esgotado`,
        produto: entry.nome,
        texto: "Sugestão: levar mais unidades.",
      });
      seen.add(key);
      return;
    }

    if (maxTaxa > 90 || avgTaxa > 90) {
      suggestions.push({
        id: `${key}-alta`,
        produto: entry.nome,
        texto: "Sugestão: aumentar produção.",
      });
      seen.add(key);
      return;
    }

    if (avgTaxa >= 70 && avgTaxa <= 90) {
      suggestions.push({
        id: `${key}-manter`,
        produto: entry.nome,
        texto: "Sugestão: manter produção semelhante.",
      });
      seen.add(key);
      return;
    }

    if (avgTaxa < 30 && entry.appearances >= 1) {
      suggestions.push({
        id: `${key}-baixa`,
        produto: entry.nome,
        texto: "Sugestão: reduzir produção ou revisar estratégia.",
      });
      seen.add(key);
      return;
    }

    if (
      entry.appearances >= 2 &&
      avgTaxa >= 45 &&
      avgTaxa <= 75 &&
      entry.taxas.every((rate) => rate >= 40 && rate <= 80)
    ) {
      suggestions.push({
        id: `${key}-estavel`,
        produto: entry.nome,
        texto: "Sugestão: manter quantidade atual.",
      });
      seen.add(key);
    }
  });

  return suggestions;
}

export type HistoryInsight = {
  label: string;
  value: string;
};

export type RevenueEvolutionPoint = {
  eventId: string;
  eventTitle: string;
  eventDate: string;
  total: number;
};

export function buildHistoryInsights(
  events: AppEvent[],
  saleProducts: SaleProduct[],
  eventClosings: EventClosing[],
  productCategories: AppTag[]
): { insights: HistoryInsight[]; evolution: RevenueEvolutionPoint[] } {
  const soldByProduct = new Map<string, { nome: string; total: number }>();
  const esgotadoByProduct = new Map<string, { nome: string; count: number }>();
  const categoryStats = new Map<
    string,
    { label: string; vendida: number; levada: number }
  >();

  saleProducts.forEach((product) => {
    const key = productHistoryKey(product);
    const row = computeSaleRow(product);
    const sold = soldByProduct.get(key) ?? { nome: product.nome, total: 0 };
    sold.total += row.quantidadeVendida;
    soldByProduct.set(key, sold);

    if (product.esgotado) {
      const esgotado = esgotadoByProduct.get(key) ?? { nome: product.nome, count: 0 };
      esgotado.count += 1;
      esgotadoByProduct.set(key, esgotado);
    }

    const category = getSaleCategory(product.categoriaId, productCategories);
    const cat = categoryStats.get(product.categoriaId) ?? {
      label: category.label,
      vendida: 0,
      levada: 0,
    };
    cat.vendida += row.quantidadeVendida;
    cat.levada += product.quantidadeLevada;
    categoryStats.set(product.categoriaId, cat);
  });

  const topSold = [...soldByProduct.values()].sort((a, b) => b.total - a.total)[0];
  const topEsgotado = [...esgotadoByProduct.values()].sort((a, b) => b.count - a.count)[0];
  const bestCategory = [...categoryStats.values()]
    .map((cat) => ({
      label: cat.label,
      rate: cat.levada > 0 ? (cat.vendida / cat.levada) * 100 : 0,
    }))
    .sort((a, b) => b.rate - a.rate)[0];

  const evolution = events
    .map((event) => {
      const closing = getEventClosing(eventClosings, event.id);
      const products = getSaleProductsForEvent(saleProducts, event.id);
      if (!closing && products.length === 0) return null;
      const total = closing ? getClosingTotal(closing) : 0;
      return {
        eventId: event.id,
        eventTitle: event.titulo,
        eventDate: event.dataFimISO,
        total,
      };
    })
    .filter((point): point is RevenueEvolutionPoint => point !== null)
    .sort((a, b) => a.eventDate.localeCompare(b.eventDate));

  const totalsWithRevenue = evolution.filter((point) => point.total > 0);
  const avgRevenue =
    totalsWithRevenue.length > 0
      ? totalsWithRevenue.reduce((sum, point) => sum + point.total, 0) /
        totalsWithRevenue.length
      : 0;

  const insights: HistoryInsight[] = [
    {
      label: "Produto mais vendido (todos os eventos)",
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
      label: "Categoria com melhor desempenho",
      value: bestCategory && bestCategory.rate > 0 ? bestCategory.label : "—",
    },
    {
      label: "Média de faturamento por evento",
      value: avgRevenue > 0 ? formatCurrency(avgRevenue) : "—",
    },
  ];

  return { insights, evolution };
}

export function formatCurrency(value: number) {
  return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function formatPercent(value: number) {
  return `${value.toFixed(1)}%`;
}
