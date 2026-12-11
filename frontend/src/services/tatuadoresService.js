import { apiRequest } from './http';

const MOCK_TATUADORES = [
  {
    id_tatuador: 'a0000000-0000-0000-0000-000000000001',
    nome: 'Pedro Henrique',
    especialidades: 'Realismo, Blackwork',
    bio: 'Focado em composições de alto contraste, sombras marcadas e peças autorais.',
    foto: null,
  },
  {
    id_tatuador: 'a0000000-0000-0000-0000-000000000002',
    nome: 'Marco Fênix',
    especialidades: 'Oriental, Old School',
    bio: 'Traços clássicos, cores sólidas e fluxos orientais pensados para a anatomia.',
    foto: null,
  },
  {
    id_tatuador: 'a0000000-0000-0000-0000-000000000003',
    nome: 'Ana Sombra',
    especialidades: 'Fine Line, Blackwork',
    bio: 'Linhas precisas, composições delicadas e artes botânicas ou geométricas.',
    foto: null,
  },
];

const MOCK_HORARIOS = {
  manha: ['09:00', '10:30'],
  tarde: ['14:00', '16:00'],
  noite: ['18:30'],
};

export async function listarTatuadores() {
  try {
    const data = await apiRequest('/tatuadores');
    return Array.isArray(data) ? data : data.items || data.tatuadores || [];
  } catch {
    return MOCK_TATUADORES;
  }
}

export async function obterTatuadorPorId(id) {
  try {
    return await apiRequest(`/tatuadores/${id}`);
  } catch {
    return MOCK_TATUADORES.find((t) => String(t.id_tatuador) === String(id)) || null;
  }
}

export async function consultarHorariosTatuador(id, dataPreferida = '') {
  try {
    const query = dataPreferida ? `?data=${encodeURIComponent(dataPreferida)}` : '';
    return await apiRequest(`/tatuadores/${id}/horarios${query}`);
  } catch {
    return MOCK_HORARIOS;
  }
}