import { apiRequest } from './http';

const MOCK_TATUADORES = [
  {
    id: 1,
    nome: 'Pedro Henrique',
    bio: 'Especialista em composições de alto contraste, sombras marcadas e peças autorais.',
    foto_url: null,
    especialidades: ['Realismo', 'Blackwork'],
  },
  {
    id: 2,
    nome: 'Marco Fênix',
    bio: 'Traços clássicos, cores sólidas e fluxos orientais pensados para a anatomia.',
    foto_url: null,
    especialidades: ['Oriental', 'Old School'],
  },
  {
    id: 3,
    nome: 'Ana Sombra',
    bio: 'Linhas precisas, composições delicadas e artes botânicas ou geométricas.',
    foto_url: null,
    especialidades: ['Fine Line', 'Blackwork'],
  },
];

export function normalizarTatuador(raw) {
  if (!raw) return null;
  const especialidades = Array.isArray(raw.especialidades)
    ? raw.especialidades
    : typeof raw.especialidades === 'string'
    ? raw.especialidades
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  return {
    id: Number(raw.id ?? raw.id_tatuador),
    nome: raw.nome || '',
    bio: raw.bio || '',
    foto_url: raw.foto_url ?? raw.foto ?? null,
    especialidades,
  };
}

export async function listarTatuadores() {
  try {
    const data = await apiRequest('/tatuadores');
    const lista = Array.isArray(data) ? data : data?.itens || data?.items || [];
    return lista.map(normalizarTatuador);
  } catch {
    return MOCK_TATUADORES;
  }
}

export async function obterTatuadorPorId(id) {
  if (!id) return null;
  try {
    const data = await apiRequest(`/tatuadores/${Number(id)}`);
    return normalizarTatuador(data);
  } catch {
    return MOCK_TATUADORES.find((t) => Number(t.id) === Number(id)) || null;
  }
}

export async function consultarHorariosTatuador(id, dataISO) {
  if (!id || !dataISO) {
    return { data: dataISO || '', horarios: [] };
  }

  try {
    const query = `?data=${encodeURIComponent(dataISO)}`;
    const res = await apiRequest(`/tatuadores/${Number(id)}/horarios${query}`);
    return {
      data: res?.data || dataISO,
      horarios: Array.isArray(res?.horarios) ? res.horarios : [],
    };
  } catch {
    // Mock para teste local quando o back-end ainda não respondeu
    return {
      data: dataISO,
      horarios: ['09:00', '10:30', '14:30', '16:00'],
    };
  }
}