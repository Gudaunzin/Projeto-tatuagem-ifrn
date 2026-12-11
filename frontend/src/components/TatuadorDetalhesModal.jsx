import { useEffect, useState } from 'react';
import { obterTatuadorPorId, consultarHorariosTatuador } from '../services';

function getDataHojeISO() {
  return new Date().toISOString().split('T')[0];
}

export default function TatuadorDetalhesModal({ tatuadorId, onFechar, onAgendarComTatuador }) {
  const [detalhes, setDetalhes] = useState(null);
  const [dataConsulta, setDataConsulta] = useState(getDataHojeISO);
  const [horarios, setHorarios] = useState([]);
  const [carregandoPerfil, setCarregandoPerfil] = useState(true);
  const [carregandoHorarios, setCarregandoHorarios] = useState(false);

  useEffect(() => {
    if (!tatuadorId) return;
    let ativo = true;
    setCarregandoPerfil(true);

    obterTatuadorPorId(tatuadorId).then((info) => {
      if (!ativo) return;
      setDetalhes(info);
      setCarregandoPerfil(false);
    });

    return () => {
      ativo = false;
    };
  }, [tatuadorId]);

  useEffect(() => {
    if (!tatuadorId || !dataConsulta) return;
    let ativo = true;
    setCarregandoHorarios(true);

    consultarHorariosTatuador(tatuadorId, dataConsulta).then((res) => {
      if (!ativo) return;
      setHorarios(res?.horarios || []);
      setCarregandoHorarios(false);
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
            Informações Públicas &amp; Horários
          </span>
          <button className="btn-outline" style={{ padding: '6px 12px' }} onClick={onFechar}>
            Fechar
          </button>
        </div>

        {carregandoPerfil ? (
          <p className="footer-copy">Carregando perfil...</p>
        ) : (
          <>
            <h3 style={{ fontSize: '1.6rem' }}>{detalhes?.nome || 'Tatuador'}</h3>

            {Array.isArray(detalhes?.especialidades) && detalhes.especialidades.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {detalhes.especialidades.map((esp) => (
                  <span key={esp} className="filter-pill active">
                    {esp}
                  </span>
                ))}
              </div>
            )}

            {detalhes?.bio && <p style={{ fontSize: '0.92rem' }}>{detalhes.bio}</p>}

            <label className="field-label">
              Data para consultar disponibilidade (AAAA-MM-DD)
              <input
                type="date"
                className="field-input"
                value={dataConsulta}
                onChange={(e) => setDataConsulta(e.target.value)}
              />
            </label>

            <div>
              <span className="field-label" style={{ marginBottom: '8px' }}>
                Horários disponíveis em {dataConsulta}
              </span>

              {carregandoHorarios ? (
                <span className="footer-copy">Consultando horários...</span>
              ) : horarios.length > 0 ? (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {horarios.map((slot) => (
                    <span key={slot} className="filter-pill">
                      {slot}
                    </span>
                  ))}
                </div>
              ) : (
                <span className="footer-copy">Nenhum horário disponível para esta data.</span>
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