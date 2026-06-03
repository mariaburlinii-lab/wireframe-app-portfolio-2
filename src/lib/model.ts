export type Task = {
  id: string;
  titulo: string;
  subtitulo: string;
  descricao: string;
  /** ID da etiqueta de tarefa */
  labelId: TaskLabelId;
  diaISO: string;
  hora: string;
  status: "pending" | "completed";
  eventId?: string;
};

export type TaskLabel = {
  id: string;
  nome: string;
  color: string;
};

/** Categoria editável (nome + cor) — etiqueta de tarefa ou tipo de produto. */
export type AppTag = {
  id: string;
  nome: string;
  color: string;
};

export type TagId = string;
export type ProductCategoryId = TagId;
export type TaskLabelId = TagId;

/** Fornecedor global — reutilizável em vários eventos via produtos produzidos. */
export type Supplier = {
  id: string;
  nome: string;
  /** UF — estado do fornecedor */
  estado: string;
  /** ID do tipo de produto (categoria) */
  tipoProduto: ProductCategoryId;
  /** Prazo de produção em dias */
  prazoProducaoDias: number;
  /** Prazo de entrega em dias */
  prazoEntregaDias: number;
  contato: string;
  observacoes: string;
  avaliacao: number;
  tipoEntrega: "normal" | "expressa";
  createdAt: string;
};

export type ProductStage = "desenvolvimento" | "producao" | "finalizado";

export type Meta = {
  id: string;
  titulo: string;
  descricao: string;
  cor: string;
  /** Etiqueta de tarefa (planejamento / produção) */
  taskLabelId?: string;
  status: "pending" | "completed";
  createdAt: string;
  eventId?: string;
};

export type AppEvent = {
  id: string;
  titulo: string;
  descricao: string;
  /** Calendário do evento (operação / fechamentos) */
  dataInicioISO: string;
  dataFimISO: string;
  cor: string;
  /** Duração inclusiva do evento em dias */
  duracaoDias: number;
  /** Calendário de preparação (produção / pipeline / planejamento) */
  preparacaoInicioISO: string;
  /** Por padrão igual à data de início do evento */
  preparacaoLimiteISO: string;
  /** Dias entre início da preparação e a data limite (limite não incluso) */
  preparacaoDias: number;
};

export type ProductionEvent = {
  colecaoNome: string;
};

export const EVENT_COLORS = [
  "#4285F4",
  "#34A853",
  "#FBBC05",
  "#EA4335",
  "#9334E6",
  "#FF6D01",
] as const;

export const META_COLORS = EVENT_COLORS;

export const PRODUCT_TYPES = [
  { id: "sticker", label: "Sticker" },
  { id: "print", label: "Print" },
  { id: "ecobag", label: "Ecobag" },
  { id: "adesivo", label: "Adesivo" },
] as const;

export type ProductTypeId = (typeof PRODUCT_TYPES)[number]["id"];

export type Product = {
  id: string;
  nome: string;
  /** ID do tipo de produto (categoria) */
  tipoProduto: ProductCategoryId;
  descricao?: string;
  colecao: string;
  quantidade: number;
  quantidadeProducao: number;
  gasto: number;
  stage: ProductStage;
  supplierId?: string;
  createdAt: string;
  eventId?: string;
};

export const initialProductionEvent: ProductionEvent = {
  colecaoNome: "",
};

export const initialEvents: AppEvent[] = [];

export const TASK_LABELS: TaskLabel[] = [
  { id: "planejamento", nome: "Planejamento", color: "#4285F4" },
  { id: "producao", nome: "Produção", color: "#34A853" },
  { id: "marketing", nome: "Marketing", color: "#FBBC05" },
  { id: "urgente", nome: "Urgente", color: "#EA4335" },
  { id: "financeiro", nome: "Financeiro", color: "#9334E6" },
];

export const BRAZILIAN_UF = [
  "AC",
  "AL",
  "AP",
  "AM",
  "BA",
  "CE",
  "DF",
  "ES",
  "GO",
  "MA",
  "MT",
  "MS",
  "MG",
  "PA",
  "PB",
  "PR",
  "PE",
  "PI",
  "RJ",
  "RN",
  "RS",
  "RO",
  "RR",
  "SC",
  "SP",
  "SE",
  "TO",
] as const;

export type BrazilianUF = (typeof BRAZILIAN_UF)[number];

export const SUPPLIER_PRODUCT_TYPES = [
  "Sticker",
  "Print",
  "Chaveiro",
  "Ecobag",
  "Botton",
  "Marcador de Página",
  "Cartela de Adesivos",
  "Standee",
  "Caneca",
  "Camiseta",
  "Papelaria",
  "Outros",
] as const;

export type SupplierProductType = (typeof SUPPLIER_PRODUCT_TYPES)[number];

export const initialTasks: Task[] = [];
export const initialSuppliers: Supplier[] = [];
export const initialProducts: Product[] = [];

/** @deprecated Use TagId — mantido para compatibilidade de tipos legados */
export type SaleCategoryId = TagId;

export type SaleDayReturn = {
  dayIndex: number;
  quantidadeRetornada: number;
  esgotado: boolean;
};

export type SaleProduct = {
  id: string;
  nome: string;
  /** ID do tipo de produto */
  categoriaId: ProductCategoryId;
  precoUnitario: number;
  quantidadeLevada: number;
  quantidadeRetornada: number;
  esgotado: boolean;
  eventId: string;
  libraryProductId?: string;
  /** Fechamento diário operacional */
  retornosPorDia?: SaleDayReturn[];
};

export const SALE_CATEGORIES: {
  id: SaleCategoryId;
  label: string;
  color: string;
}[] = [
  { id: "sticker", label: "Sticker", color: "#FBBC05" },
  { id: "print", label: "Print", color: "#4285F4" },
  { id: "ecobag", label: "Ecobag", color: "#34A853" },
  { id: "chaveiro", label: "Chaveiro", color: "#9334E6" },
  { id: "adesivo_holografico", label: "Adesivo holográfico", color: "#F472B6" },
  { id: "outros", label: "Outros", color: "#9CA3AF" },
];

export const initialSaleProducts: SaleProduct[] = [];

export type LibraryProductOrigin = "pipeline" | "manual";
export type LibraryProductStatus = "ativo" | "inativo";

export type LibraryProduct = {
  id: string;
  nome: string;
  /** ID do tipo de produto */
  categoriaId: ProductCategoryId;
  precoUnitario: number;
  quantidadeEstoque: number;
  /** Quantidade produzida ao finalizar no pipeline */
  quantidadeProduzida?: number;
  /** Fornecedor vinculado na produção */
  supplierId?: string;
  /** Custo de produção registrado ao finalizar */
  custoProducao?: number;
  origem: LibraryProductOrigin;
  status: LibraryProductStatus;
  novoNoPipeline: boolean;
  pipelineProductId?: string;
  createdAt: string;
  updatedAt: string;
};

export type EventCatalogProduct = {
  id: string;
  libraryProductId: string;
  eventId: string;
  /** Estoque da biblioteca no momento do vínculo ao evento */
  estoqueAtualReferencia: number;
  /** Unidades a produzir adicionalmente para este evento */
  quantidadeProducaoEvento: number;
  /** @deprecated legado — migrado para estoqueAtualReferencia + quantidadeProducaoEvento */
  quantidadeDesejada?: number;
};

export const LIBRARY_ORIGIN_LABELS: Record<LibraryProductOrigin, string> = {
  pipeline: "Pipeline",
  manual: "Manual",
};

export const LIBRARY_STATUS_LABELS: Record<LibraryProductStatus, string> = {
  ativo: "Ativo",
  inativo: "Inativo",
};

export const initialLibraryProducts: LibraryProduct[] = [];
export const initialEventCatalogProducts: EventCatalogProduct[] = [];

export type OperationalClosingMode = "unico" | "diario";
export type FinancialClosingMode = "consolidado" | "diario";

export type DailyFinancialEntry = {
  dayIndex: number;
  valorPix: number;
  valorCartao: number;
  valorDinheiro: number;
  despesaAlimentacao: number;
  despesaTransporte: number;
  despesaEstacionamento: number;
  despesaOutros: number;
};

export type EventClosing = {
  eventId: string;
  modoOperacional: OperationalClosingMode;
  modoFinanceiro: FinancialClosingMode;
  valorPix: number;
  valorCartao: number;
  valorDinheiro: number;
  despesaMesaInscricao: number;
  despesaHospedagem: number;
  despesaAlimentacao: number;
  despesaTransporte: number;
  despesaEstacionamento: number;
  despesaOutros: number;
  lancamentosDiarios?: DailyFinancialEntry[];
  updatedAt: string;
};

export const initialEventClosings: EventClosing[] = [];
