import TatuadorCard from '../components/TatuadorCard';

export default function InicioPage({
  tatuadores,
  onIrParaOrcamento,
  onIrParaProjetos,
  onSelecionarArtista,
  onVerDetalhesArtista,
}) {
  return (
    <>
      <section className="hero-section">
        <div className="container">
          <div className="hero-eyebrow">
            <img src="/images/Golden_Star_Symbol.jpeg" alt="" />
            <span>Estúdio de Arte &amp; Tatuagem</span>
          </div>

          <h1 className="hero-title">
            Toda jornada merece uma <em>marca.</em>
          </h1>

          <p className="hero-subtitle">
            Agende pelo site &nbsp;•&nbsp; Acompanhe pelo WhatsApp
          </p>

          <div className="hero-actions">
            <button className="btn-gold" onClick={onIrParaOrcamento}>
              Solicitar Orçamento
            </button>
            <button className="btn-outline" onClick={onIrParaProjetos}>
              Ver Projetos
            </button>
          </div>
        </div>
      </section>

      <section className="page-section">
        <div className="container">
          <div className="section-header">
            <span className="section-kicker">Tripulação do Estúdio</span>
            <h2 className="section-title">
              Nossos <em>Tatuadores</em>
            </h2>
          </div>

          <div className="tatuadores-grid">
            {tatuadores.map((t, index) => (
              <TatuadorCard
                key={t.id_tatuador}
                tatuador={t}
                indice={index}
                onAgendar={onSelecionarArtista}
                onVerDetalhes={onVerDetalhesArtista}
              />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}