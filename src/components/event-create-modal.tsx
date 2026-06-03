"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EventRangePicker } from "@/components/event-range-picker";
import { ModalPortal } from "@/components/modal-portal";
import { useAppActions } from "@/components/app-state";
import {
  computeEventDurationDays,
  computePreparationPeriodDays,
  formatEventDateRange,
  formatEventDurationDays,
  formatPreparationDateRange,
  formatPreparationPeriodDays,
} from "@/lib/event-utils";
import { EVENT_COLORS } from "@/lib/model";

type EventCreateModalProps = {
  open: boolean;
  onClose: () => void;
};

const EMPTY_FORM = {
  titulo: "",
  descricao: "",
  dataInicioISO: "",
  dataFimISO: "",
  preparacaoInicioISO: "",
  preparacaoLimiteISO: "",
  cor: EVENT_COLORS[0] as string,
};

export function EventCreateModal({ open, onClose }: EventCreateModalProps) {
  const { addEvent } = useAppActions();
  const [titulo, setTitulo] = useState(EMPTY_FORM.titulo);
  const [descricao, setDescricao] = useState(EMPTY_FORM.descricao);
  const [dataInicioISO, setDataInicioISO] = useState(EMPTY_FORM.dataInicioISO);
  const [dataFimISO, setDataFimISO] = useState(EMPTY_FORM.dataFimISO);
  const [preparacaoInicioISO, setPreparacaoInicioISO] = useState(
    EMPTY_FORM.preparacaoInicioISO
  );
  const [preparacaoLimiteISO, setPreparacaoLimiteISO] = useState(
    EMPTY_FORM.preparacaoLimiteISO
  );
  const [cor, setCor] = useState<string>(EMPTY_FORM.cor);
  const prevEventStartRef = useRef("");

  useEffect(() => {
    if (!open) return;
    setTitulo(EMPTY_FORM.titulo);
    setDescricao(EMPTY_FORM.descricao);
    setDataInicioISO(EMPTY_FORM.dataInicioISO);
    setDataFimISO(EMPTY_FORM.dataFimISO);
    setPreparacaoInicioISO(EMPTY_FORM.preparacaoInicioISO);
    setPreparacaoLimiteISO(EMPTY_FORM.preparacaoLimiteISO);
    setCor(EMPTY_FORM.cor);
    prevEventStartRef.current = "";
  }, [open]);

  useEffect(() => {
    if (!dataInicioISO) return;
    setPreparacaoLimiteISO((limite) => {
      if (!limite || limite === prevEventStartRef.current) return dataInicioISO;
      return limite;
    });
    prevEventStartRef.current = dataInicioISO;
  }, [dataInicioISO]);

  const handleEventRangeChange = useCallback((startISO: string, endISO: string) => {
    setDataInicioISO(startISO);
    setDataFimISO(endISO);
  }, []);

  const handlePreparationRangeChange = useCallback((startISO: string, endISO: string) => {
    setPreparacaoInicioISO(startISO);
    setPreparacaoLimiteISO(endISO);
  }, []);

  const duracaoDias =
    dataInicioISO && dataFimISO
      ? computeEventDurationDays(dataInicioISO, dataFimISO)
      : 0;

  const preparacaoDias =
    preparacaoInicioISO && preparacaoLimiteISO
      ? computePreparationPeriodDays(preparacaoInicioISO, preparacaoLimiteISO)
      : 0;

  function handleSave() {
    if (
      !titulo.trim() ||
      !dataInicioISO ||
      !dataFimISO ||
      !preparacaoInicioISO ||
      !preparacaoLimiteISO
    ) {
      return;
    }
    addEvent({
      titulo: titulo.trim(),
      descricao: descricao.trim(),
      dataInicioISO,
      dataFimISO,
      preparacaoInicioISO,
      preparacaoLimiteISO,
      cor,
    });
    onClose();
  }

  const canSave =
    Boolean(titulo.trim()) &&
    Boolean(dataInicioISO) &&
    Boolean(dataFimISO) &&
    Boolean(preparacaoInicioISO) &&
    Boolean(preparacaoLimiteISO);

  if (!open) return null;

  return (
    <ModalPortal open onClose={onClose}>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold">Inserir Evento</h2>
        <button
          type="button"
          className="rounded-md p-1 hover:bg-secondary"
          onClick={onClose}
          aria-label="Fechar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="max-h-[70vh] space-y-5 overflow-y-auto pr-1">
        <label className="block space-y-1 text-sm">
          <span className="font-medium">Título do evento</span>
          <input
            className="w-full rounded-md border border-border p-2"
            placeholder="Ex: Evento de Maio"
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
          />
        </label>

        <label className="block space-y-1 text-sm">
          <span className="font-medium">Descrição</span>
          <textarea
            className="w-full rounded-md border border-border p-2"
            rows={3}
            placeholder="Detalhes do evento (opcional)"
            value={descricao}
            onChange={(e) => setDescricao(e.target.value)}
          />
        </label>

        <div className="space-y-3 rounded-md border border-border bg-secondary/20 p-3">
          <div>
            <p className="text-sm font-semibold">Dados do evento</p>
            <p className="text-xs text-muted-foreground">
              Calendário do evento — alimenta fechamentos, controle diário e sugestões de
              estoque.
            </p>
          </div>
          <EventRangePicker
            dataInicioISO={dataInicioISO}
            dataFimISO={dataFimISO}
            onChange={handleEventRangeChange}
            startLabel="Data de Início do Evento"
            endLabel="Data de Término do Evento"
            hint="Selecione o início e o término do evento no calendário."
          />
          {dataInicioISO && dataFimISO ? (
            <div className="rounded-md border border-border bg-white p-3 text-sm">
              <p className="text-xs font-medium uppercase text-muted-foreground">
                Duração do Evento
              </p>
              <p className="mt-1 text-lg font-semibold">{formatEventDurationDays(duracaoDias)}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {formatEventDateRange(dataInicioISO, dataFimISO)}
              </p>
            </div>
          ) : null}
        </div>

        <div className="space-y-3 rounded-md border border-border bg-secondary/20 p-3">
          <div>
            <p className="text-sm font-semibold">Planejamento e preparação</p>
            <p className="text-xs text-muted-foreground">
              Calendário de preparação — alimenta produção, pipeline e cronograma. Por padrão, a
              data limite acompanha o início do evento.
            </p>
          </div>
          <EventRangePicker
            dataInicioISO={preparacaoInicioISO}
            dataFimISO={preparacaoLimiteISO}
            onChange={handlePreparationRangeChange}
            startLabel="Data de Início da Preparação"
            endLabel="Data Limite da Preparação"
            hint="Selecione quando a preparação começa e a data limite (geralmente o início do evento)."
          />
          {preparacaoInicioISO && preparacaoLimiteISO ? (
            <div className="rounded-md border border-border bg-white p-3 text-sm">
              <p className="text-xs font-medium uppercase text-muted-foreground">
                Período de Preparação
              </p>
              <p className="mt-1 text-lg font-semibold">
                {formatPreparationPeriodDays(preparacaoDias)}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {formatPreparationDateRange(preparacaoInicioISO, preparacaoLimiteISO)}
              </p>
            </div>
          ) : null}
        </div>

        <div className="space-y-2">
          <p className="text-sm font-medium">Cor do evento</p>
          <div className="flex flex-wrap gap-2">
            {EVENT_COLORS.map((color) => (
              <button
                key={color}
                type="button"
                className={`h-8 w-8 rounded-full border-2 ${
                  cor === color ? "border-foreground ring-2 ring-offset-2" : "border-transparent"
                }`}
                style={{ backgroundColor: color }}
                onClick={() => setCor(color)}
                aria-label={`Cor ${color}`}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="flex justify-end gap-2 border-t border-border pt-4">
        <Button type="button" variant="outline" onClick={onClose}>
          Cancelar
        </Button>
        <Button type="button" onClick={handleSave} disabled={!canSave}>
          Salvar evento
        </Button>
      </div>
    </ModalPortal>
  );
}
