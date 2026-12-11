import { apiRequest } from './http';

export async function criarAgendamento(formData) {
  return await apiRequest('/agendamentos', {
    method: 'POST',
    body: formData,
  });
}