import { useEffect, useState } from 'react';
import { listarTatuadores } from './services';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import TatuadorDetalhesModal from './components/TatuadorDetalhesModal';
import InicioPage from './pages/InicioPage';
import ProjetosPage from './pages/ProjetosPage';
import OrcamentoPage from './pages/OrcamentoPage';

export default function App() {
  const [abaAtiva, setAbaAtiva] = useState('inicio');
  const [tatuadores, setTatuadores] = useState([]);
  const [estiloFiltro, setEstiloFiltro] = useState('');
  const [tatuadorSelecionado, setTatuadorSelecionado] = useState('');
  const [modalTatuadorId, setModalTatuadorId] = useState(null);

  useEffect(() => {
    listarTatuadores().then(setTatuadores);
  }, []);

  const navegarPara = (aba) => {
    setAbaAtiva(aba);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelecionarArtista = (id_tatuador) => {
    setModalTatuadorId(null);
    setTatuadorSelecionado(id_tatuador);
    navegarPara('orcamento');
  };

  return (
    <div className="app-wrapper">
      <Navbar abaAtiva={abaAtiva} onSelecionarAba={navegarPara} />

      {abaAtiva === 'inicio' && (
        <InicioPage
          tatuadores={tatuadores}
          onIrParaOrcamento={() => navegarPara('orcamento')}
          onIrParaProjetos={() => navegarPara('projetos')}
          onSelecionarArtista={handleSelecionarArtista}
          onVerDetalhesArtista={(id) => setModalTatuadorId(id)}
        />
      )}

      {abaAtiva === 'projetos' && (
        <ProjetosPage
          tatuadores={tatuadores}
          estiloFiltro={estiloFiltro}
          onAlterarFiltro={setEstiloFiltro}
          onAgendar={handleSelecionarArtista}
        />
      )}

      {abaAtiva === 'orcamento' && (
        <OrcamentoPage
          key={tatuadorSelecionado}
          tatuadores={tatuadores}
          tatuadorInicialId={tatuadorSelecionado}
        />
      )}

      <TatuadorDetalhesModal
        tatuadorId={modalTatuadorId}
        onFechar={() => setModalTatuadorId(null)}
        onAgendarComTatuador={handleSelecionarArtista}
      />

      <Footer />
    </div>
  );
}