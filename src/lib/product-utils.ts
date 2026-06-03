import type {
  AppEvent,
  EventCatalogProduct,
  LibraryProduct,
  Product,
  SaleProduct,
  Supplier,
  TagId,
} from "@/lib/model";
import { resolveProductCategoryId } from "@/lib/categories";
import { computeEventDurationDays } from "@/lib/event-utils";
import { computeSaleRow, getSaleCategory, productHistoryKey } from "@/lib/sale-utils";
import type { AppTag } from "@/lib/model";

/** Quantidade planejada — mantida em quantidadeProducao e espelhada em quantidade. */
export function getPlannedQuantity(product: Pick<Product, "quantidade" | "quantidadeProducao">) {
  return Math.max(
    0,
    Math.round(product.quantidadeProducao || product.quantidade || 0)
  );
}

export type ProductionCostLine = {
  id: string;
  produto: string;
  quantidadeProducao: number;
  fornecedor: string;
  custo: number;
};

export function buildProductionCostLines(
  eventId: string | null,
  products: Product[],
  suppliers: Supplier[]
): ProductionCostLine[] {
  if (!eventId) return [];

  return products
    .filter((product) => product.eventId === eventId)
    .map((product) => {
      const qty = getPlannedQuantity(product);
      const custo = Math.max(0, Number(product.gasto ?? 0));
      if (qty <= 0 && custo <= 0) return null;
      const supplier = suppliers.find((item) => item.id === product.supplierId);
      return {
        id: product.id,
        produto: product.nome,
        quantidadeProducao: qty,
        fornecedor: supplier?.nome ?? "—",
        custo,
      };
    })
    .filter((line): line is ProductionCostLine => line !== null)
    .sort((a, b) => a.produto.localeCompare(b.produto));
}

export function sumProductionCosts(lines: ProductionCostLine[]) {
  return lines.reduce((sum, line) => sum + line.custo, 0);
}

/** Produtos de produção/pipeline que utilizam o fornecedor (histórico). */
export function getProductsBySupplier(products: Product[], supplierId: string): Product[] {
  return products.filter((product) => product.supplierId === supplierId);
}

export function countProductsBySupplier(products: Product[], supplierId: string): number {
  return getProductsBySupplier(products, supplierId).length;
}

/** Eventos em que produtos do fornecedor foram utilizados. */
export function getEventIdsForSupplier(products: Product[], supplierId: string): string[] {
  const ids = new Set<string>();
  for (const product of getProductsBySupplier(products, supplierId)) {
    if (product.eventId) ids.add(product.eventId);
  }
  return [...ids];
}

export function mapPipelineTypeToCategory(
  tipo: TagId,
  productCategories: AppTag[]
): TagId {
  if (tipo === "adesivo") return resolveProductCategoryId("adesivo_holografico", productCategories);
  return resolveProductCategoryId(tipo, productCategories);
}

export function getCatalogForEvent(
  catalog: EventCatalogProduct[],
  eventId: string | null
) {
  if (!eventId) return [];
  return catalog.filter((item) => item.eventId === eventId);
}

export function computeEstoqueTotalEvento(catalog: EventCatalogProduct) {
  return Math.max(
    0,
    Math.round(catalog.estoqueAtualReferencia) + Math.round(catalog.quantidadeProducaoEvento)
  );
}

/** @deprecated use computeEstoqueTotalEvento */
export function computeProducaoNecessaria(estoque: number, desejada: number) {
  return Math.max(0, desejada - estoque);
}

export type CatalogRow = {
  catalog: EventCatalogProduct;
  library: LibraryProduct;
  estoqueTotalEvento: number;
};

export function buildCatalogRows(
  catalog: EventCatalogProduct[],
  libraryProducts: LibraryProduct[],
  eventId: string | null
): CatalogRow[] {
  const items = getCatalogForEvent(catalog, eventId);
  return items
    .map((item) => {
      const library = libraryProducts.find((p) => p.id === item.libraryProductId);
      if (!library) return null;
      return {
        catalog: item,
        library,
        estoqueTotalEvento: computeEstoqueTotalEvento(item),
      };
    })
    .filter((row): row is CatalogRow => row !== null);
}

export type ProductionSuggestion = {
  id: string;
  produto: string;
  texto: string;
  quantidadeSugerida: number;
  mediaVendidaPorDia: number;
  ultimoEvento: string;
  ultimaLevada: number;
  ultimaVenda: number;
  duracaoEventoReferencia: number;
};

/** Média vendida por dia × duração do próximo evento. */
export function computeStockSuggestionFromSale(
  quantidadeVendida: number,
  eventDurationDays: number,
  nextEventDurationDays: number
) {
  const duracao = Math.max(1, eventDurationDays);
  const nextDuration = Math.max(1, nextEventDurationDays);
  const mediaVendidaPorDia = quantidadeVendida / duracao;
  return {
    mediaVendidaPorDia: Math.round(mediaVendidaPorDia * 10) / 10,
    sugestaoProximoEvento: Math.max(1, Math.ceil(mediaVendidaPorDia * nextDuration)),
  };
}

function getLatestPastSalesByProduct(
  saleProducts: SaleProduct[],
  events: AppEvent[],
  currentEventId: string | null
) {
  const eventById = new Map(events.map((e) => [e.id, e]));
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

  return latestByKey;
}

export function buildProductionSuggestions(
  saleProducts: SaleProduct[],
  events: AppEvent[],
  currentEventId: string | null
): ProductionSuggestion[] {
  const activeEvent = events.find((e) => e.id === currentEventId) ?? null;
  const nextDuration = activeEvent?.duracaoDias ?? 1;
  const latestByKey = getLatestPastSalesByProduct(saleProducts, events, currentEventId);
  const suggestions: ProductionSuggestion[] = [];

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
      produto: product.nome,
      texto: `Sugestão: ${mediaVendidaPorDia} un./dia × ${nextDuration} ${
        nextDuration === 1 ? "dia" : "dias"
      } do evento.`,
      quantidadeSugerida: sugestaoProximoEvento,
      mediaVendidaPorDia,
      ultimoEvento: event.titulo,
      ultimaLevada: product.quantidadeLevada,
      ultimaVenda: row.quantidadeVendida,
      duracaoEventoReferencia: duracao,
    });
  });

  return suggestions.sort((a, b) => a.produto.localeCompare(b.produto));
}

export function libraryFromPipelineProduct(
  product: Product,
  productCategories: AppTag[]
): Omit<LibraryProduct, "id"> {
  const now = new Date().toISOString();
  const qty = getPlannedQuantity(product);
  return {
    nome: product.nome,
    categoriaId: mapPipelineTypeToCategory(product.tipoProduto, productCategories),
    precoUnitario: 0,
    quantidadeEstoque: qty,
    quantidadeProduzida: qty,
    supplierId: product.supplierId,
    custoProducao: Math.max(0, Number(product.gasto ?? 0)),
    origem: "pipeline",
    status: "ativo",
    novoNoPipeline: true,
    pipelineProductId: product.id,
    createdAt: now,
    updatedAt: now,
  };
}

/** Insere ou atualiza item da biblioteca a partir de produto finalizado na produção/pipeline. */
export function upsertLibraryFromPipelineProduct(
  libraryProducts: LibraryProduct[],
  product: Product,
  productCategories: AppTag[],
  normalize: (partial: Partial<LibraryProduct>, categories: AppTag[]) => LibraryProduct
): LibraryProduct[] {
  const payload = libraryFromPipelineProduct(product, productCategories);
  const existingIndex = libraryProducts.findIndex(
    (item) => item.pipelineProductId === product.id
  );

  if (existingIndex >= 0) {
    const existing = libraryProducts[existingIndex];
    return libraryProducts.map((item, index) =>
      index === existingIndex
        ? normalize(
            {
              ...existing,
              nome: payload.nome,
              categoriaId: payload.categoriaId,
              quantidadeEstoque: payload.quantidadeEstoque,
              quantidadeProduzida: payload.quantidadeProduzida,
              supplierId: payload.supplierId,
              custoProducao: payload.custoProducao,
              origem: "pipeline",
              status: "ativo",
              novoNoPipeline: true,
              updatedAt: new Date().toISOString(),
            },
            productCategories
          )
        : item
    );
  }

  return [
    ...libraryProducts,
    normalize(
      {
        id: `lib-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        ...payload,
      },
      productCategories
    ),
  ];
}

export { getSaleCategory };
