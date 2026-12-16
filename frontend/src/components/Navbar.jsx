export default function Navbar({ abaAtiva, onSelecionarAba }) {
  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <button className="brand-btn" onClick={() => onSelecionarAba('inicio')}>
          <img
            src="/images/Compass_Logo_Outline.jpeg"
            alt="Bússola Newgate"
            className="brand-compass"
          />
          <span className="brand-title">
            Newgate <em>Tattoo&apos;s</em>
          </span>
        </button>

        <nav className="nav-links">
          <button
            className={`nav-btn ${abaAtiva === 'inicio' ? 'active' : ''}`}
            onClick={() => onSelecionarAba('inicio')}
          >
            Início
          </button>
          <button
            className={`nav-btn ${abaAtiva === 'projetos' ? 'active' : ''}`}
            onClick={() => onSelecionarAba('projetos')}
          >
            Projetos
          </button>
          <button
            className={`nav-btn ${abaAtiva === 'orcamento' ? 'active' : ''}`}
            onClick={() => onSelecionarAba('orcamento')}
          >
            Orçamento
          </button>
          <button className="nav-btn nav-painel" onClick={() => onSelecionarAba('painel')}>
            Área do tatuador
          </button>
        </nav>
      </div>
    </header>
  );
}