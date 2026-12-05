/** Estado de carregamento da página do inventário (também é o shell estático). */
export default function EsqueletoInventario() {
  return (
    <main className="pagina" aria-busy="true" aria-label="Carregando inventário">
      <div className="esqueleto esqueleto-titulo" />
      <div className="metricas">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="esqueleto esqueleto-cartao" />
        ))}
      </div>
      <div className="esqueleto esqueleto-bloco" />
    </main>
  );
}
