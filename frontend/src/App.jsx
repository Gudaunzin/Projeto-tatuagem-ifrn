import { useEffect, useState } from 'react';
import { getTatuadores, getEstilos, criarAgendamento } from './services/api';

// Helper para deixar o último nome em itálico dourado igual ao card "Pedro Henrique"
function formatarNomeArtista(nomeCompleto) {
  const partes = nomeCompleto.trim().split(' ');
  if (partes.length === 1) return <>{nomeCompleto}</>;
  const sobrenome = partes.pop();
  return (
    <>
      {partes.join(' ')} <span>{sobrenome}</span>
    </>
  );
}

export default function App() {
  const [abaAtiva, setAbaAtiva] = useState('inicio');
  const [tatuadores, setTatuadores] = useState([]);
  const [estilos, setEstilos] = useState([]);
  const [estiloFiltro, setEstiloFiltro] = useState('');

  // Campos do formulário batendo exatamente com o banco de dados
  const [form, setForm] = useState({
    nome: '',
    data_nascimento: '',
    whatsapp: '',
    id_tatuador: '',
    id_estilo: '',
    local_corpo: '',
    descricao_ideia: '',
    data_preferida: '',
    periodo: 'manha',
    nome_responsavel: '',
  });
  const [referencias, setReferencias] = useState([]);
  const [docResponsavel, setDocResponsavel] = useState(null);
  const [mensagemStatus, setMensagemStatus] = useState('');

  useEffect(() => {
    getTatuadores().then(setTatuadores);
    getEstilos().then(setEstilos);
  }, []);

  // Verifica se o cliente tem menos de 18 anos pela data de nascimento
  const isMenorDeIdade = () => {
    if (!form.data_nascimento) return false;
    const hoje = new Date();
    const nasc = new Date(form.data_nascimento);
    let idade = hoje.getFullYear() - nasc.getFullYear();
    const m = hoje.getMonth() - nasc.getMonth();
    if (m < 0 || (m === 0 && hoje.getDate() < nasc.getDate())) idade--;
    return idade < 18;
  };

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  // Respeita o trigger do banco: no máximo 5 referências
  const handleArquivosReferencia = (e) => {
    const arquivos = Array.from(e.target.files);
    if (arquivos.length > 5) {
      alert('O limite máximo do banco é de 5 imagens de referência!');
      e.target.value = '';
      setReferencias([]);
      return;
    }
    setReferencias(arquivos);
  };

  const selecionarArtista = (id_tatuador) => {
    setForm({ ...form, id_tatuador });
    setAbaAtiva('orcamento');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMensagemStatus('Enviando para o FastAPI...');

    const dadosEnvio = new FormData();
    Object.entries(form).forEach(([chave, valor]) => {
      if (valor) dadosEnvio.append(chave, valor);
    });

    referencias.forEach((arquivo) => {
      dadosEnvio.append('referencias', arquivo);
    });

    if (isMenorDeIdade() && docResponsavel) {
      dadosEnvio.append('arquivo_documento', docResponsavel);
    }

    try {
      await criarAgendamento(dadosEnvio);
      setMensagemStatus('Agendamento cadastrado no banco com sucesso!');
    } catch (err) {
      console.log('Dados prontos que seriam enviados:', Object.fromEntries(dadosEnvio));
      setMensagemStatus(`Aviso: ${err.message} (Confira o console F12 para ver os dados montados)`);
    }
  };

  return (
    <div className="app-wrapper">
      {/* CABEÇALHO E MENU */}
      <header className="navbar">
        <div className="container navbar-inner">
          <button className="brand-btn" onClick={() => setAbaAtiva('inicio')}>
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
              onClick={() => setAbaAtiva('inicio')}
            >
              Início
            </button>
            <button
              className={`nav-btn ${abaAtiva === 'projetos' ? 'active' : ''}`}
              onClick={() => setAbaAtiva('projetos')}
            >
              Projetos
            </button>
            <button
              className={`nav-btn ${abaAtiva === 'orcamento' ? 'active' : ''}`}
              onClick={() => setAbaAtiva('orcamento')}
            >
              Orçamento
            </button>
          </nav>
        </div>
      </header>

      {/* TELA 1: INÍCIO */}
      {abaAtiva === 'inicio' && (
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
                <button className="btn-gold" onClick={() => setAbaAtiva('orcamento')}>
                  Solicitar Orçamento
                </button>
                <button className="btn-outline" onClick={() => setAbaAtiva('projetos')}>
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
                  <article key={t.id_tatuador} className="wanted-card">
                    <div className="wanted-top">
                      <span>WANTED &nbsp;•&nbsp; Nº {String(index + 1).padStart(2, '0')}</span>
                      <span className="wanted-compass-badge">✦</span>
                    </div>

                    <div className="wanted-photo-box">
                      {t.foto ? (
                        <img src={t.foto} alt={t.nome} />
                      ) : (
                        <span className="wanted-photo-placeholder">[Foto do Tatuador]</span>
                      )}
                    </div>

                    <h3 className="wanted-name">{formatarNomeArtista(t.nome)}</h3>

                    <div className="wanted-footer">
                      <span className="wanted-specs">
                        {t.especialidades ? t.especialidades.replace(/,/g, ' •') : 'Arte Autoral'}
                      </span>
                      <span className="wanted-reward">Recompensa: Arte</span>
                    </div>

                    <button
                      className="btn-gold"
                      style={{ width: '100%' }}
                      onClick={() => selecionarArtista(t.id_tatuador)}
                    >
                      Agendar com Artista
                    </button>
                  </article>
                ))}
              </div>
            </div>
          </section>
        </>
      )}

      {/* TELA 2: PROJETOS (FILTRO POR ESTILO DO BANCO) */}
      {abaAtiva === 'projetos' && (
        <section className="page-section">
          <div className="container">
            <div className="section-header">
              <span className="section-kicker">Portfólio Oficial</span>
              <h2 className="section-title">
                Projetos <em>Realizados</em>
              </h2>
            </div>

            <div className="filter-bar">
              <button
                className={`filter-pill ${estiloFiltro === '' ? 'active' : ''}`}
                onClick={() => setEstiloFiltro('')}
              >
                Todas
              </button>
              {estilos.map((est) => (
                <button
                  key={est.id_estilo}
                  className={`filter-pill ${estiloFiltro === est.nome ? 'active' : ''}`}
                  onClick={() => setEstiloFiltro(est.nome)}
                >
                  {est.nome}
                </button>
              ))}
            </div>

            <div className="gallery-grid">
              {(estiloFiltro
                ? estilos.filter((e) => e.nome === estiloFiltro)
                : estilos
              ).map((est, idx) => (
                <div key={est.id_estilo} className="gallery-card">
                  <div className="gallery-thumb">
                    <span>[Galeria {est.nome}]</span>
                  </div>
                  <div className="gallery-info">
                    <strong>Projeto #{String(idx + 1).padStart(2, '0')}</strong>
                    <span className="gallery-tag">{est.nome}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* TELA 3: ORÇAMENTO / AGENDAMENTO */}
      {abaAtiva === 'orcamento' && (
        <section className="page-section">
          <div className="container">
            <div className="section-header">
              <span className="section-kicker">Inicie sua Jornada</span>
              <h2 className="section-title">
                Solicitar <em>Orçamento</em>
              </h2>
            </div>

            <div className="budget-layout">
              <aside className="budget-aside">
                <h3>
                  Vamos dar vida às <em>suas ideias.</em>
                </h3>
                <p>
                  Preencha as coordenadas do seu projeto. Nossa equipe analisará as referências e
                  entrará em contato pelo WhatsApp.
                </p>
                <ul className="budget-steps">
                  <li>
                    <strong>01.</strong> Escolha seu artista e estilo favorito
                  </li>
                  <li>
                    <strong>02.</strong> Informe o local do corpo e detalhes da arte
                  </li>
                  <li>
                    <strong>03.</strong> Anexe até 5 imagens de referência
                  </li>
                </ul>
              </aside>

              <form onSubmit={handleSubmit} className="form-card">
                <div className="form-row">
                  <label className="field-label">
                    Tatuador *
                    <select
                      className="field-select"
                      name="id_tatuador"
                      value={form.id_tatuador}
                      onChange={handleChange}
                      required
                    >
                      <option value="">Escolha um artista...</option>
                      {tatuadores.map((t) => (
                        <option key={t.id_tatuador} value={t.id_tatuador}>
                          {t.nome} ({t.especialidades})
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="field-label">
                    Estilo da Tatuagem *
                    <select
                      className="field-select"
                      name="id_estilo"
                      value={form.id_estilo}
                      onChange={handleChange}
                      required
                    >
                      <option value="">Escolha um estilo...</option>
                      {estilos.map((e) => (
                        <option key={e.id_estilo} value={e.id_estilo}>
                          {e.nome}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="form-row">
                  <label className="field-label">
                    Seu Nome *
                    <input
                      className="field-input"
                      type="text"
                      name="nome"
                      placeholder="Nome completo"
                      value={form.nome}
                      onChange={handleChange}
                      required
                    />
                  </label>

                  <label className="field-label">
                    Data de Nascimento *
                    <input
                      className="field-input"
                      type="date"
                      name="data_nascimento"
                      value={form.data_nascimento}
                      onChange={handleChange}
                      required
                    />
                  </label>
                </div>

                {/* BLOCO CONDICIONAL: SÓ APARECE SE FOR MENOR DE 18 ANOS */}
                {isMenorDeIdade() && (
                  <div className="minor-box">
                    <span className="minor-box-title">
                      Cliente menor de 18 anos — Autorização do Responsável
                    </span>
                    <label className="field-label">
                      Nome do Responsável *
                      <input
                        className="field-input"
                        type="text"
                        name="nome_responsavel"
                        value={form.nome_responsavel}
                        onChange={handleChange}
                        required
                      />
                    </label>
                    <label className="field-label">
                      Documento do Responsável (PDF/Foto)
                      <input
                        className="field-input"
                        type="file"
                        onChange={(e) => setDocResponsavel(e.target.files[0])}
                      />
                    </label>
                  </div>
                )}

                <div className="form-row">
                  <label className="field-label">
                    WhatsApp (com DDD) *
                    <input
                      className="field-input"
                      type="tel"
                      name="whatsapp"
                      placeholder="+55 84 99999-9999"
                      value={form.whatsapp}
                      onChange={handleChange}
                      required
                    />
                  </label>

                  <label className="field-label">
                    Local do Corpo *
                    <input
                      className="field-input"
                      type="text"
                      name="local_corpo"
                      placeholder="Ex: Antebraço, Costas..."
                      value={form.local_corpo}
                      onChange={handleChange}
                      required
                    />
                  </label>
                </div>

                <label className="field-label">
                  Descrição da Ideia *
                  <textarea
                    className="field-textarea"
                    name="descricao_ideia"
                    rows="3"
                    placeholder="Descreva tamanho aproximado, elementos e detalhes..."
                    value={form.descricao_ideia}
                    onChange={handleChange}
                    required
                  />
                </label>

                <div className="form-row">
                  <label className="field-label">
                    Data Preferida
                    <input
                      className="field-input"
                      type="date"
                      name="data_preferida"
                      value={form.data_preferida}
                      onChange={handleChange}
                    />
                  </label>

                  <div className="field-label">
                    <span>Período Preferido</span>
                    <div className="periodo-group">
                      {[
                        { valor: 'manha', rotulo: 'Manhã' },
                        { valor: 'tarde', rotulo: 'Tarde' },
                        { valor: 'noite', rotulo: 'Noite' },
                      ].map((item) => (
                        <label
                          key={item.valor}
                          className={`periodo-option ${
                            form.periodo === item.valor ? 'selected' : ''
                          }`}
                        >
                          <input
                            type="radio"
                            name="periodo"
                            value={item.valor}
                            checked={form.periodo === item.valor}
                            onChange={handleChange}
                          />
                          {item.rotulo}
                        </label>
                      ))}
                    </div>
                  </div>
                </div>

                <label className="field-label">
                  Anexar Referências (Máximo 5 imagens)
                  <div className="file-dropzone">
                    <input
                      type="file"
                      multiple
                      accept="image/*"
                      onChange={handleArquivosReferencia}
                    />
                    <p style={{ marginTop: '8px', fontSize: '0.8rem', color: 'var(--gold)' }}>
                      {referencias.length}/5 arquivo(s) selecionado(s)
                    </p>
                  </div>
                </label>

                <button type="submit" className="btn-gold" style={{ width: '100%' }}>
                  Finalizar Orçamento
                </button>

                {mensagemStatus && <div className="status-banner">{mensagemStatus}</div>}
              </form>
            </div>
          </div>
        </section>
      )}

      {/* RODAPÉ */}
      <footer className="site-footer">
        <div className="container footer-inner">
          <div className="brand-title">
            Newgate <em>Tattoo&apos;s</em>
          </div>
          <p className="footer-copy">
            Agende pelo site &nbsp;•&nbsp; Acompanhe pelo WhatsApp &nbsp;•&nbsp; © {new Date().getFullYear()}
          </p>
        </div>
      </footer>
    </div>
  );
}