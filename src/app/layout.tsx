import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AppStateProvider } from "@/components/app-state";
import "./globals.css";

export const metadata: Metadata = {
  title: "Wireframe Desktop App",
  description: "Aplicação operacional desktop baseada em wireframe PDF",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body>
        <AppStateProvider>{children}</AppStateProvider>
      </body>
    </html>
  );
}
