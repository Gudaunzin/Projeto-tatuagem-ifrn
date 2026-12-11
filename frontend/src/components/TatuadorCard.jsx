function formatarNomeArtista(nomeCompleto = '') {
  const partes = nomeCompleto.trim().split(' ');
  if (partes.length <= 1) return <>{nomeCompleto}</>;
  const sobrenome = partes.pop();
  return (
    <>
      {partes.join(' ')} <span>{sobrenome}</span>
    </>
  );
}

export default function TatuadorCard({ tatuador, indice, onAgendar, onVerDetalhes }) {
  const especialidadesTexto =
    Array.isArray(tatuador.especialidades) && tatuador.especialidades.length > 0
      ? tatuador.especialidades.join(' • ')
      : 'Arte Autoral';

  return (
    <article className="wanted-card">
      <div className="wanted-top">
        <span>WANTED &nbsp;•&nbsp; Nº {String(indice + 1).padStart(2, '0')}</span>
        <span className="wanted-compass-badge">✦</span>
      </div>

      <div className="wanted-photo-box">
        {tatuador.foto_url ? (
          <img src={tatuador.foto_url} alt={tatuador.nome} />
        ) : (
          <span className="wanted-photo-placeholder">[Foto do Tatuador]</span>
        )}
      </div>

      <h3 className="wanted-name">{formatarNomeArtista(tatuador.nome)}</h3>

      <div className="wanted-footer">
        <span className="wanted-specs">{especialidadesTexto}</span>
        <span className="wanted-reward">Recompensa: Arte</span>
      </div>

      <div style={{ display: 'flex', gap: '10px' }}>
        <button
          className="btn-outline"
          style={{ flex: 1, padding: '12px 14px' }}
          onClick={() => onVerDetalhes(tatuador.id)}
        >
          Perfil &amp; Horários
        </button>
        <button
          className="btn-gold"
          style={{ flex: 1, padding: '12px 14px' }}
          onClick={() => onAgendar(tatuador.id)}
        >
          Agendar
        </button>
      </div>
    </article>
  );
}