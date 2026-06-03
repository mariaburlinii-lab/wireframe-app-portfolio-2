"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function ControleVendasPage() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/fechamento-operacional");
  }, [router]);
  return null;
}
