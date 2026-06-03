"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { EventSelector } from "@/components/event-selector";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

const links = [
  { href: "/", label: "Dashboard principal" },
  { href: "/calendario", label: "Calendário semanal" },
  { href: "/fornecedores", label: "Fornecedores" },
  { href: "/producao", label: "Produção" },
  { href: "/pipeline", label: "Pipeline de produtos" },
  { href: "/etiquetas-e-categorias", label: "Etiquetas e categorias" },
  { href: "/biblioteca-produtos", label: "Biblioteca de Produtos" },
  { href: "/produtos-evento", label: "Produtos do Evento" },
  { href: "/fechamento-operacional", label: "Fechamento operacional" },
  { href: "/fechamento-financeiro", label: "Fechamento financeiro" },
];

const EVENT_FILTER_PAGES = [
  "/",
  "/producao",
  "/pipeline",
  "/fornecedores",
  "/produtos-evento",
  "/fechamento-operacional",
  "/fechamento-financeiro",
];

export function AppShell({
  children,
  title,
}: {
  children: ReactNode;
  title: string;
}) {
  const pathname = usePathname();
  const showEventSelector = EVENT_FILTER_PAGES.includes(pathname);

  return (
    <div className="mx-auto flex h-screen min-w-[1366px] max-w-[1920px] gap-4 p-4">
      <aside className="w-[280px] rounded-xl border border-border bg-white p-4 shadow-panel">
        <h1 className="mb-6 text-base font-semibold tracking-wide text-foreground">
          Painel Operacional
        </h1>
        <nav className="space-y-2">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "block rounded-md border border-border px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground",
                pathname === link.href && "bg-secondary text-foreground"
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </aside>
      <main className="flex-1 rounded-xl border border-border bg-white p-4 shadow-panel">
        <div className="mb-4 border-b border-border pb-3">
          <div className="flex items-start justify-between gap-4">
            <h2 className="text-xl font-semibold text-foreground">{title}</h2>
            {showEventSelector ? <EventSelector className="max-w-sm flex-1" /> : null}
          </div>
        </div>
        {children}
      </main>
    </div>
  );
}
