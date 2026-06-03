"use client";

import { useMemo } from "react";
import { AppShell } from "@/components/layout/shell";
import { Card } from "@/components/ui/card";
import { useAppState } from "@/components/app-state";
import {
  emptyEventClosingFull,
  formatCurrency,
  getFinancialTotals,
} from "@/lib/closing-utils";
import { formatEventDurationDays } from "@/lib/event-utils";
import {
  buildProductionCostLines,
  sumProductionCosts,
} from "@/lib/product-utils";
import type { DailyFinancialEntry, FinancialClosingMode } from "@/lib/model";

function ModeRadio({
  name,
  value,
  current,
  label,
  onChange,
}: {
  name: string;
  value: string;
  current: string;
  label: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-2 rounded-md border border-border p-3 text-sm">
      <input
        type="radio"
        name={name}
        className="mt-1"
        checked={current === value}
        onChange={() => onChange(value)}
      />
      <span>{label}</span>
    </label>
  );
}

function MoneyField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (raw: string) => void;
}) {
  return (
    <label className="block">
      <span className="text-muted-foreground">{label}</span>
      <input
        type="number"
        min={0}
        step="0.01"
        className="mt-1 w-full rounded-md border border-border p-2"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}

type DailyPatch = Partial<
  Pick<
    DailyFinancialEntry,
    | "valorPix"
    | "valorCartao"
    | "valorDinheiro"
    | "despesaAlimentacao"
    | "despesaTransporte"
    | "despesaEstacionamento"
    | "despesaOutros"
  >
>;

export default function FechamentoFinanceiroPage() {
  const {
    activeEvent,
    activeEventId,
    activeEventClosing,
    activeProducts,
    suppliers,
    updateEventClosing,
    updateDailyFinancial,
  } = useAppState();

  const duracaoDias = activeEvent?.duracaoDias ?? 1;

  const closing = useMemo(() => {
    if (!activeEventId) return null;
    return activeEventClosing ?? emptyEventClosingFull(activeEventId);
  }, [activeEventId, activeEventClosing]);

  const modoFinanceiro: FinancialClosingMode = closing?.modoFinanceiro ?? "consolidado";

  const productionCosts = useMemo(
    () => buildProductionCostLines(activeEventId, activeProducts, suppliers),
    [activeEventId, activeProducts, suppliers]
  );

  const productionCostsTotal = useMemo(
    () => sumProductionCosts(productionCosts),
    [productionCosts]
  );

  const financial = useMemo(
    () =>
      closing ? getFinancialTotals(closing, duracaoDias, productionCostsTotal) : null,
    [closing, duracaoDias, productionCostsTotal]
  );

  const resultCards = useMemo(() => {
    if (!financial) return [];
    if (modoFinanceiro === "diario") {
      const days = Math.max(1, duracaoDias);
      return [
        { label: "Receita total", value: formatCurrency(financial.receitaTotal) },
        { label: "Receita por dia", value: formatCurrency(financial.receitaPorDia) },
        { label: "Despesas do evento", value: formatCurrency(financial.despesasEvento) },
        { label: "Custos de produção", value: formatCurrency(financial.custosProducao) },
        { label: "Despesas totais", value: formatCurrency(financial.despesasTotais) },
        {
          label: "Despesa por dia",
          value: formatCurrency(financial.despesasTotais / days),
        },
        { label: "Lucro líquido", value: formatCurrency(financial.lucroLiquido) },
        { label: "Lucro por dia", value: formatCurrency(financial.lucroPorDia) },
      ];
    }
    return [
      { label: "Receita total", value: formatCurrency(financial.receitaTotal) },
      { label: "Despesas do evento", value: formatCurrency(financial.despesasEvento) },
      { label: "Custos de produção", value: formatCurrency(financial.custosProducao) },
      { label: "Despesas totais", value: formatCurrency(financial.despesasTotais) },
      { label: "Lucro líquido", value: formatCurrency(financial.lucroLiquido) },
    ];
  }, [financial, modoFinanceiro, duracaoDias]);

  function patchClosing(patch: Parameters<typeof updateEventClosing>[1]) {
    if (!activeEventId) return;
    updateEventClosing(activeEventId, patch);
  }

  function handleConsolidatedField(
    field:
      | "valorPix"
      | "valorCartao"
      | "valorDinheiro"
      | "despesaMesaInscricao"
      | "despesaHospedagem"
      | "despesaAlimentacao"
      | "despesaTransporte"
      | "despesaEstacionamento"
      | "despesaOutros",
    raw: string
  ) {
    patchClosing({ [field]: Number(raw) || 0 });
  }

  function handleDaily(dayIndex: number, patch: DailyPatch) {
    if (!activeEventId) return;
    updateDailyFinancial(activeEventId, dayIndex, patch);
  }

  return (
    <AppShell title="Fechamento financeiro">
      <div className="grid h-[calc(100vh-150px)] grid-cols-12 gap-4 overflow-auto">
        <div className="col-span-12">
          <p className="text-sm text-muted-foreground">
            {activeEvent
              ? `Análise financeira — ${activeEvent.titulo} · ${formatEventDurationDays(duracaoDias)}`
              : "Selecione um evento no seletor acima."}
          </p>
        </div>

        {!activeEventId || !closing ? (
          <Card className="col-span-12 p-6 text-sm text-muted-foreground">
            Selecione um evento para registrar o fechamento financeiro.
          </Card>
        ) : (
          <>
            <Card className="col-span-12 p-4 lg:col-span-8">
              <h3 className="mb-3 text-sm font-semibold uppercase">Modo de lançamento</h3>
              <div className="mb-4 grid gap-2 sm:grid-cols-2">
                <ModeRadio
                  name="modoFinanceiro"
                  value="consolidado"
                  current={modoFinanceiro}
                  label="Consolidado no final do evento"
                  onChange={(value) =>
                    patchClosing({ modoFinanceiro: value as FinancialClosingMode })
                  }
                />
                <ModeRadio
                  name="modoFinanceiro"
                  value="diario"
                  current={modoFinanceiro}
                  label="Controle diário"
                  onChange={(value) =>
                    patchClosing({ modoFinanceiro: value as FinancialClosingMode })
                  }
                />
              </div>

              <h3 className="mb-3 text-sm font-semibold uppercase">Receitas</h3>
              {modoFinanceiro === "consolidado" ? (
                <div className="mb-6 grid gap-3 sm:grid-cols-3">
                  <MoneyField
                    label="PIX (R$)"
                    value={closing.valorPix}
                    onChange={(raw) => handleConsolidatedField("valorPix", raw)}
                  />
                  <MoneyField
                    label="Cartão (R$)"
                    value={closing.valorCartao}
                    onChange={(raw) => handleConsolidatedField("valorCartao", raw)}
                  />
                  <MoneyField
                    label="Dinheiro (R$)"
                    value={closing.valorDinheiro}
                    onChange={(raw) => handleConsolidatedField("valorDinheiro", raw)}
                  />
                </div>
              ) : (
                <div className="mb-6 space-y-4">
                  {closing.lancamentosDiarios?.map((entry) => (
                    <div key={entry.dayIndex} className="rounded-lg border border-border p-3">
                      <p className="mb-2 text-sm font-semibold">Dia {entry.dayIndex}</p>
                      <div className="grid gap-3 sm:grid-cols-3">
                        <MoneyField
                          label="PIX (R$)"
                          value={entry.valorPix}
                          onChange={(raw) =>
                            handleDaily(entry.dayIndex, { valorPix: Number(raw) || 0 })
                          }
                        />
                        <MoneyField
                          label="Cartão (R$)"
                          value={entry.valorCartao}
                          onChange={(raw) =>
                            handleDaily(entry.dayIndex, { valorCartao: Number(raw) || 0 })
                          }
                        />
                        <MoneyField
                          label="Dinheiro (R$)"
                          value={entry.valorDinheiro}
                          onChange={(raw) =>
                            handleDaily(entry.dayIndex, { valorDinheiro: Number(raw) || 0 })
                          }
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <h3 className="mb-3 text-sm font-semibold uppercase">Despesas fixas (evento)</h3>
              <div className="mb-6 grid gap-3 sm:grid-cols-2">
                <MoneyField
                  label="Mesa / Inscrição (R$)"
                  value={closing.despesaMesaInscricao}
                  onChange={(raw) => handleConsolidatedField("despesaMesaInscricao", raw)}
                />
                <MoneyField
                  label="Hospedagem (R$)"
                  value={closing.despesaHospedagem}
                  onChange={(raw) => handleConsolidatedField("despesaHospedagem", raw)}
                />
              </div>

              <h3 className="mb-3 text-sm font-semibold uppercase">Despesas variáveis</h3>
              {modoFinanceiro === "consolidado" ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  <MoneyField
                    label="Alimentação (R$)"
                    value={closing.despesaAlimentacao}
                    onChange={(raw) => handleConsolidatedField("despesaAlimentacao", raw)}
                  />
                  <MoneyField
                    label="Transporte (R$)"
                    value={closing.despesaTransporte}
                    onChange={(raw) => handleConsolidatedField("despesaTransporte", raw)}
                  />
                  <MoneyField
                    label="Estacionamento (R$)"
                    value={closing.despesaEstacionamento}
                    onChange={(raw) => handleConsolidatedField("despesaEstacionamento", raw)}
                  />
                  <MoneyField
                    label="Outros (R$)"
                    value={closing.despesaOutros}
                    onChange={(raw) => handleConsolidatedField("despesaOutros", raw)}
                  />
                </div>
              ) : (
                <div className="space-y-4">
                  {closing.lancamentosDiarios?.map((entry) => (
                    <div
                      key={`var-${entry.dayIndex}`}
                      className="rounded-lg border border-border p-3"
                    >
                      <p className="mb-2 text-sm font-semibold">Dia {entry.dayIndex}</p>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <MoneyField
                          label="Alimentação (R$)"
                          value={entry.despesaAlimentacao}
                          onChange={(raw) =>
                            handleDaily(entry.dayIndex, {
                              despesaAlimentacao: Number(raw) || 0,
                            })
                          }
                        />
                        <MoneyField
                          label="Transporte (R$)"
                          value={entry.despesaTransporte}
                          onChange={(raw) =>
                            handleDaily(entry.dayIndex, {
                              despesaTransporte: Number(raw) || 0,
                            })
                          }
                        />
                        <MoneyField
                          label="Estacionamento (R$)"
                          value={entry.despesaEstacionamento}
                          onChange={(raw) =>
                            handleDaily(entry.dayIndex, {
                              despesaEstacionamento: Number(raw) || 0,
                            })
                          }
                        />
                        <MoneyField
                          label="Outros (R$)"
                          value={entry.despesaOutros}
                          onChange={(raw) =>
                            handleDaily(entry.dayIndex, { despesaOutros: Number(raw) || 0 })
                          }
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card className="col-span-12 p-4">
              <h3 className="mb-3 text-sm font-semibold uppercase">Custos de Produção</h3>
              <p className="mb-3 text-xs text-muted-foreground">
                Registrados automaticamente a partir dos produtos do pipeline e produção
                deste evento.
              </p>
              {productionCosts.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Nenhum custo de produção cadastrado para este evento.
                </p>
              ) : (
                <>
                  <div className="overflow-x-auto rounded-lg border border-border">
                    <table className="w-full min-w-[640px] text-sm">
                      <thead>
                        <tr className="border-b border-border bg-secondary/50 text-left text-xs uppercase text-muted-foreground">
                          <th className="px-3 py-2 font-medium">Produto</th>
                          <th className="px-3 py-2 text-center font-medium">
                            Quantidade Produzida
                          </th>
                          <th className="px-3 py-2 font-medium">Fornecedor</th>
                          <th className="px-3 py-2 text-right font-medium">Custo</th>
                        </tr>
                      </thead>
                      <tbody>
                        {productionCosts.map((line) => (
                          <tr key={line.id} className="border-b border-border last:border-0">
                            <td className="px-3 py-2 font-medium">{line.produto}</td>
                            <td className="px-3 py-2 text-center">{line.quantidadeProducao}</td>
                            <td className="px-3 py-2">{line.fornecedor}</td>
                            <td className="px-3 py-2 text-right">{formatCurrency(line.custo)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <p className="mt-3 text-sm font-semibold">
                    Total de Custos de Produção: {formatCurrency(productionCostsTotal)}
                  </p>
                </>
              )}
            </Card>

            <Card className="col-span-12 p-4 lg:col-span-4">
              <h3 className="mb-3 text-sm font-semibold uppercase">Resultados</h3>
              {financial ? (
                <div className="space-y-3 text-sm">
                  {resultCards.map((item) => (
                    <div
                      key={item.label}
                      className="rounded-md border border-border bg-secondary/30 p-3"
                    >
                      <p className="text-xs text-muted-foreground">{item.label}</p>
                      <p className="text-lg font-semibold">{item.value}</p>
                    </div>
                  ))}
                </div>
              ) : null}
            </Card>
          </>
        )}
      </div>
    </AppShell>
  );
}
