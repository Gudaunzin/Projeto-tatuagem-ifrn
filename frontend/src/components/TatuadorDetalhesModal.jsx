import { useEffect, useState } from 'react';
import { obterTatuadorPorId, consultarHorariosTatuador } from '../services';

export default function TatuadorDetalhesModal({ tatuadorId, onFechar, onAgendarComTatuador }) {
  const [detalhes, setDetalhes] = useState(null);
  const [horarios, setHorarios] = useState(null);
  const [dataConsulta, setDataConsulta] = useState('');
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    if (!tatuadorId) return;
    let ativo = true;
    setCarregando(true);

    Promise.all([
      obterTatuadorPorId(tatuadorId),
      consultarHorariosTatuador(tatuadorId, dataConsulta),
    ]).then(([info, slots]) => {
      if (!ativo) return;
      setDetalhes(info);
      setHorarios(slots);
      setCarregando(false);
    });

    return () => {
      ativo = false;
    };
  }, [tatuadorId, dataConsulta]);

  if (!tatuadorId) return null;

  return (
    <div
      onClick={onFechar}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0, 0, 0, 0.78)',
        display: 'grid',
        placeItems: 'center',
        padding: '20px',
        zIndex: 200,
      }}
    >
      <div
        className="form-card"
        style={{ maxWidth: '540px', width: '100%' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span className="section-kicker" style={{ margin: 0 }}>
            Informações Públicas &amp; Disponibilidade
          </span>
          <button className="btn-outline" style={{ padding: '6px 12px' }} onClick={onFechar}>
            Fechar
          </button>
        </div>

        {carregando ? (
          <p className="footer-copy">Consultando artista e horários...</p>
        ) : (
          <>
            <h3 style={{ fontSize: '1.6rem' }}>{detalhes?.nome || 'Tatuador'}</h3>
            <p className="wanted-specs">
              {detalhes?.especialidades || 'Especialidades não informadas'}
            </p>
            {detalhes?.bio && <p style={{ fontSize: '0.92rem' }}>{detalhes.bio}</p>}

            <label className="field-label">
              Consultar data (opcional)
              <input
                type="date"
                className="field-input"
                value={dataConsulta}
                onChange={(e) => setDataConsulta(e.target.value)}
              />
            </label>

            <div>
              <span className="field-label" style={{ marginBottom: '8px' }}>
                Horários disponíveis
              </span>
              {Array.isArray(horarios) ? (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {horarios.length ? (
                    horarios.map((h, i) => (
                      <span key={i} className="filter-pill">
                        {typeof h === 'string' ? h : h.horario || h.hora}
                      </span>
                    ))
                  ) : (
                    <span className="footer-copy">Sem horários cadastrados para este filtro.</span>
                  )}
                </div>
              ) : horarios && typeof horarios === 'object' ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {Object.entries(horarios).map(([periodo, lista]) => (
                    <div key={periodo} style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
                      <strong style={{ textTransform: 'capitalize', color: 'var(--gold)', minWidth: '64px' }}>
                        {periodo}:
                      </strong>
                      {(Array.isArray(lista) ? lista : []).map((slot, i) => (
                        <span key={i} className="filter-pill">
                          {slot}
                        </span>
                      ))}
                    </div>
                  ))}
                </div>
              ) : (
                <span className="footer-copy">Disponibilidade sob consulta no orçamento.</span>
              )}
            </div>

            <button
              className="btn-gold"
              style={{ width: '100%' }}
              onClick={() => onAgendarComTatuador(tatuadorId)}
            >
              Solicitar Orçamento com {detalhes?.nome?.split(' ')[0] || 'Artista'}
            </button>
          </>
        )}
      </div>
    </div>
  );
}