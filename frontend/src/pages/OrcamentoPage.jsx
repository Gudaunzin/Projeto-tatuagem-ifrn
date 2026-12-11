import { useEffect, useState } from 'react';
import { criarAgendamento, consultarHorariosTatuador } from '../services';

const ESTILOS_OPCOES = [
  'Old School',
  'Fine Line',
  'Oriental',
  'Blackwork',
  'Colorida',
  'Realismo',
];

const FORM_INICIAL = {
  nome: '',
  data_nascimento: '',
  whatsapp: '',
  id_tatuador: '',
  estilo: '',
  local_corpo: '',
  descricao_ideia: '',
  data_preferida: '',
  periodo: 'manha',
  nome_responsavel: '',
};

export default function OrcamentoPage({ tatuadores, tatuadorInicialId = '' }) {
  const [form, setForm] = useState({
    ...FORM_INICIAL,
    id_tatuador: tatuadorInicialId || '',
  });
  const [horariosDisponiveis, setHorariosDisponiveis] = useState(null);
  const [referencias, setReferencias] = useState([]);
  const [docResponsavel, setDocResponsavel] = useState(null);
  const [mensagemStatus, setMensagemStatus] = useState('');

  useEffect(() => {
    if (!form.id_tatuador) {
      setHorariosDisponiveis(null);
      return;
    }
    consultarHorariosTatuador(form.id_tatuador, form.data_preferida).then(setHorariosDisponiveis);
  }, [form.id_tatuador, form.data_preferida]);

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

  const handleArquivosReferencia = (e) => {
    const arquivos = Array.from(e.target.files);
    if (arquivos.length > 5) {
      alert('O limite máximo é de 5 imagens de referência!');
      e.target.value = '';
      setReferencias([]);
      return;
    }
    setReferencias(arquivos);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMensagemStatus('Enviando solicitação para /api/v1/agendamentos...');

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
      setMensagemStatus('Solicitação de agendamento enviada com sucesso!');
      setForm({ ...FORM_INICIAL, id_tatuador: form.id_tatuador });
      setReferencias([]);
      setDocResponsavel(null);
    } catch (err) {
      console.log('Payload FormData preparado:', Object.fromEntries(dadosEnvio));
      setMensagemStatus(`Aviso: ${err.message}`);
    }
  };

  return (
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
                  name="estilo"
                  value={form.estilo}
                  onChange={handleChange}
                  required
                >
                  <option value="">Escolha um estilo...</option>
                  {ESTILOS_OPCOES.map((est) => (
                    <option key={est} value={est}>
                      {est}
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

            {horariosDisponiveis && (
              <div className="status-banner" style={{ fontWeight: 500 }}>
                Disponibilidade consultada para o artista selecionado.
              </div>
            )}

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
  );
}