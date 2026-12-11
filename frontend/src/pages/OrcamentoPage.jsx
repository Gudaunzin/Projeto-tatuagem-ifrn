import { useEffect, useState } from 'react';
import { criarAgendamento, consultarHorariosTatuador } from '../services';

const FORM_INICIAL = {
  nome: '',
  whatsapp: '',
  data_nascimento: '',
  tatuador_id: '',
  data: '',
  horario: '',
  estilo: '',
  local_corpo: '',
  descricao: '',
  nome_responsavel: '',
};

export default function OrcamentoPage({ tatuadores, tatuadorInicialId = '' }) {
  const [form, setForm] = useState({
    ...FORM_INICIAL,
    tatuador_id: tatuadorInicialId ? String(tatuadorInicialId) : '',
  });
  const [horariosDisponiveis, setHorariosDisponiveis] = useState([]);
  const [carregandoHorarios, setCarregandoHorarios] = useState(false);
  const [referencias, setReferencias] = useState([]);
  const [autorizacaoResponsavel, setAutorizacaoResponsavel] = useState(null);
  const [mensagemStatus, setMensagemStatus] = useState('');

  useEffect(() => {
    if (!form.tatuador_id || !form.data) {
      setHorariosDisponiveis([]);
      return;
    }

    let ativo = true;
    setCarregandoHorarios(true);

    consultarHorariosTatuador(form.tatuador_id, form.data).then((res) => {
      if (!ativo) return;
      const lista = Array.isArray(res?.horarios) ? res.horarios : [];
      setHorariosDisponiveis(lista);
      setCarregandoHorarios(false);
    });

    return () => {
      ativo = false;
    };
  }, [form.tatuador_id, form.data]);

  const isMenorDeIdade = () => {
    if (!form.data_nascimento) return false;
    const hoje = new Date();
    const [ano, mes, dia] = form.data_nascimento.split('-').map(Number);
    if (!ano || !mes || !dia) return false;

    let idade = hoje.getFullYear() - ano;
    const mesAtual = hoje.getMonth() + 1;
    const diaAtual = hoje.getDate();
    if (mesAtual < mes || (mesAtual === mes && diaAtual < dia)) idade--;
    return idade < 18;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: value,
      ...(name === 'data' ? { horario: '' } : {}),
    }));
  };

  const handleReferenciasChange = (e) => {
    const arquivos = Array.from(e.target.files || []);
    if (arquivos.length > 5) {
      alert('O limite é de até 5 imagens de referência.');
      e.target.value = '';
      setReferencias([]);
      return;
    }
    setReferencias(arquivos);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (isMenorDeIdade() && !autorizacaoResponsavel) {
      setMensagemStatus('Envie o arquivo de autorização do responsável para clientes menores de 18 anos.');
      return;
    }

    setMensagemStatus('Enviando solicitação para POST /api/v1/agendamentos...');

    const dadosEnvio = new FormData();
    dadosEnvio.append('nome', form.nome.trim());
    dadosEnvio.append('whatsapp', form.whatsapp.trim());
    dadosEnvio.append('data_nascimento', form.data_nascimento);
    dadosEnvio.append('tatuador_id', String(Number(form.tatuador_id)));
    dadosEnvio.append('data', form.data);
    dadosEnvio.append('horario', form.horario);

    // Inclui estilo/local no texto caso o back-end espere tudo em descricao
    const detalhesExtras = [
      form.estilo ? `Estilo: ${form.estilo}` : '',
      form.local_corpo ? `Local: ${form.local_corpo}` : '',
      form.nome_responsavel ? `Responsável: ${form.nome_responsavel}` : '',
    ]
      .filter(Boolean)
      .join(' | ');

    const descricaoFinal = detalhesExtras
      ? `${form.descricao.trim()} (${detalhesExtras})`
      : form.descricao.trim();

    dadosEnvio.append('descricao', descricaoFinal);

    referencias.forEach((arquivo) => {
      dadosEnvio.append('referencias', arquivo);
    });

    if (autorizacaoResponsavel) {
      dadosEnvio.append('autorizacao_responsavel', autorizacaoResponsavel);
    }

    try {
      const resposta = await criarAgendamento(dadosEnvio);
      const idCriado = resposta?.id ? ` #${resposta.id}` : '';
      const statusCriado = resposta?.status ? ` (status: ${resposta.status})` : '';
      setMensagemStatus(
        `${resposta?.mensagem || `Solicitação${idCriado} enviada com sucesso`}${statusCriado}.`
      );
      setForm({ ...FORM_INICIAL, tatuador_id: form.tatuador_id });
      setReferencias([]);
      setAutorizacaoResponsavel(null);
    } catch (err) {
      setMensagemStatus(`Erro: ${err.message}`);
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
              Escolha o tatuador, a data e o horário disponível. A solicitação passa pela análise do
              estúdio antes da confirmação.
            </p>
            <ul className="budget-steps">
              <li>
                <strong>01.</strong> Escolha o tatuador e a data desejada
              </li>
              <li>
                <strong>02.</strong> Selecione um horário disponível (HH:mm)
              </li>
              <li>
                <strong>03.</strong> Descreva a ideia e anexe até 5 referências
              </li>
            </ul>
          </aside>

          <form onSubmit={handleSubmit} className="form-card">
            <div className="form-row">
              <label className="field-label">
                Tatuador *
                <select
                  className="field-select"
                  name="tatuador_id"
                  value={form.tatuador_id}
                  onChange={handleChange}
                  required
                >
                  <option value="">Escolha um artista...</option>
                  {tatuadores.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.nome}
                      {t.especialidades?.length ? ` (${t.especialidades.join(', ')})` : ''}
                    </option>
                  ))}
                </select>
              </label>

              <label className="field-label">
                Data Desejada (AAAA-MM-DD) *
                <input
                  className="field-input"
                  type="date"
                  name="data"
                  value={form.data}
                  onChange={handleChange}
                  required
                />
              </label>
            </div>

            <div className="form-row">
              <label className="field-label">
                Horário Desejado (HH:mm) *
                {horariosDisponiveis.length > 0 ? (
                  <select
                    className="field-select"
                    name="horario"
                    value={form.horario}
                    onChange={handleChange}
                    required
                  >
                    <option value="">
                      {carregandoHorarios ? 'Carregando horários...' : 'Selecione um horário...'}
                    </option>
                    {horariosDisponiveis.map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    className="field-input"
                    type="time"
                    name="horario"
                    value={form.horario}
                    onChange={handleChange}
                    required
                  />
                )}
                {form.tatuador_id && form.data && (
                  <small style={{ color: 'var(--text-secondary)', textTransform: 'none' }}>
                    {carregandoHorarios
                      ? 'Consultando disponibilidade...'
                      : horariosDisponiveis.length > 0
                      ? `Disponíveis: ${horariosDisponiveis.join(', ')}`
                      : 'Sem slots retornados para a data; informe HH:mm se desejar.'}
                  </small>
                )}
              </label>

              <label className="field-label">
                Estilo / Local (Opcional)
                <input
                  className="field-input"
                  type="text"
                  name="local_corpo"
                  placeholder="Ex: Fine Line • Antebraço"
                  value={form.local_corpo}
                  onChange={handleChange}
                />
              </label>
            </div>

            <div className="form-row">
              <label className="field-label">
                Nome Completo *
                <input
                  className="field-input"
                  type="text"
                  name="nome"
                  placeholder="Seu nome completo"
                  value={form.nome}
                  onChange={handleChange}
                  required
                />
              </label>

              <label className="field-label">
                Data de Nascimento (AAAA-MM-DD) *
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
                  Cliente menor de 18 anos — Autorização do Responsável Obrigatória
                </span>
                <label className="field-label">
                  Nome do Responsável (para registro na descrição)
                  <input
                    className="field-input"
                    type="text"
                    name="nome_responsavel"
                    placeholder="Nome do responsável legal"
                    value={form.nome_responsavel}
                    onChange={handleChange}
                  />
                </label>
                <label className="field-label">
                  Arquivo de Autorização (autorizacao_responsavel) *
                  <input
                    className="field-input"
                    type="file"
                    name="autorizacao_responsavel"
                    accept="image/jpeg,image/png,application/pdf"
                    onChange={(e) => setAutorizacaoResponsavel(e.target.files?.[0] || null)}
                    required
                  />
                </label>
              </div>
            )}

            <label className="field-label">
              WhatsApp com DDI e DDD (E.164) *
              <input
                className="field-input"
                type="tel"
                name="whatsapp"
                placeholder="+5584999999999"
                value={form.whatsapp}
                onChange={handleChange}
                required
              />
            </label>

            <label className="field-label">
              Descrição da Tatuagem *
              <textarea
                className="field-textarea"
                name="descricao"
                rows="3"
                placeholder="Descreva sua ideia, tamanho aproximado e detalhes..."
                value={form.descricao}
                onChange={handleChange}
                required
              />
            </label>

            <label className="field-label">
              Imagens de Referência (referencias — até 5 arquivos)
              <div className="file-dropzone">
                <input
                  type="file"
                  name="referencias"
                  multiple
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleReferenciasChange}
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