const CATEGORIAS_PADRAO = [
  'Old School',
  'Fine Line',
  'Oriental',
  'Blackwork',
  'Colorida',
];

export default function ProjetosPage({
  tatuadores,
  estiloFiltro,
  onAlterarFiltro,
  onAgendar,
}) {
  const categoriasDoBanco = Array.from(
    new Set(tatuadores.flatMap((t) => t.especialidades || []))
  );
  const categorias = Array.from(new Set([...CATEGORIAS_PADRAO, ...categoriasDoBanco]));

  const tatuadoresFiltrados = estiloFiltro
    ? tatuadores.filter((t) =>
        (t.especialidades || []).some(
          (esp) => esp.toLowerCase() === estiloFiltro.toLowerCase()
        )
      )
    : tatuadores;

  return (
    <section className="page-section">
      <div className="container">
        <div className="section-header">
          <span className="section-kicker">Portfólio &amp; Especialidades</span>
          <h2 className="section-title">
            Projetos &amp; <em>Especialidades</em>
          </h2>
        </div>

        <div className="filter-bar">
          <button
            className={`filter-pill ${estiloFiltro === '' ? 'active' : ''}`}
            onClick={() => onAlterarFiltro('')}
          >
            Todas
          </button>
          {categorias.map((cat) => (
            <button
              key={cat}
              className={`filter-pill ${estiloFiltro === cat ? 'active' : ''}`}
              onClick={() => onAlterarFiltro(cat)}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="gallery-grid">
          {tatuadoresFiltrados.map((t, idx) => (
            <div key={t.id} className="gallery-card">
              <div className="gallery-thumb">
                <span>[{estiloFiltro || (t.especialidades?.[0] ?? 'Portfólio')}]</span>
              </div>
              <div className="gallery-info">
                <div>
                  <strong>{t.nome}</strong>
                  <div className="gallery-tag">
                    {t.especialidades?.length
                      ? t.especialidades.join(' • ')
                      : `Artista #${String(idx + 1).padStart(2, '0')}`}
                  </div>
                </div>
                <button
                  className="btn-outline"
                  style={{ padding: '8px 12px' }}
                  onClick={() => onAgendar(t.id)}
                >
                  Agendar
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}