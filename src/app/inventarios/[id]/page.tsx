import { Suspense } from "react";
import InventarioPagina from "@/components/inventarios/InventarioPagina";
import EsqueletoInventario from "@/components/inventarios/EsqueletoInventario";

// O ID vem da URL (useParams) e só é conhecido em tempo de requisição:
// o esqueleto é pré-renderizado como shell e o conteúdo chega em seguida.
export default function Page() {
  return (
    <Suspense fallback={<EsqueletoInventario />}>
      <InventarioPagina />
    </Suspense>
  );
}
