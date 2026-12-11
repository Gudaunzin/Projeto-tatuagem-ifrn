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
  return (
    <article className="wanted-card">
      <div className="wanted-top">
        <span>WANTED &nbsp;•&nbsp; Nº {String(indice + 1).padStart(2, '0')}</span>
        <span className="wanted-compass-badge">✦</span>
      </div>

      <div className="wanted-photo-box">
        {tatuador.foto ? (
          <img src={tatuador.foto} alt={tatuador.nome} />
        ) : (
          <span className="wanted-photo-placeholder">[Foto do Tatuador]</span>
        )}
      </div>

      <h3 className="wanted-name">{formatarNomeArtista(tatuador.nome)}</h3>

      <div className="wanted-footer">
        <span className="wanted-specs">
          {tatuador.especialidades
            ? tatuador.especialidades.replace(/,/g, ' •')
            : 'Arte Autoral'}
        </span>
        <span className="wanted-reward">Recompensa: Arte</span>
      </div>

      <div style={{ display: 'flex', gap: '10px' }}>
        <button
          className="btn-outline"
          style={{ flex: 1, padding: '12px 14px' }}
          onClick={() => onVerDetalhes(tatuador.id_tatuador)}
        >
          Perfil &amp; Horários
        </button>
        <button
          className="btn-gold"
          style={{ flex: 1, padding: '12px 14px' }}
          onClick={() => onAgendar(tatuador.id_tatuador)}
        >
          Agendar
        </button>
      </div>
    </article>
  );
}