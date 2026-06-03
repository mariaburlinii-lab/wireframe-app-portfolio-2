import { redirect } from "next/navigation";

/** Rota legada — etiquetas globais foram divididas em dois sistemas. */
export default function EtiquetasLegacyPage() {
  redirect("/etiquetas-e-categorias");
}
