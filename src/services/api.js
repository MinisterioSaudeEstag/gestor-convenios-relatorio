const API_BASE = `${import.meta.env.VITE_API_URL || ''}/api`; // sem barra no final
const TOKEN_KEY = 'auth_token';

export class ApiError extends Error {
  constructor(message, status, code, details) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (t) => localStorage.setItem(TOKEN_KEY, t);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

async function request(path, { method = 'GET', body, auth = true, signal } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const token = getToken();
  if (auth && token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (e) {
    if (e.name === 'AbortError') throw e;
    throw new ApiError('Não foi possível conectar ao servidor.', 0, 'NETWORK');
  }

  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
  }

  if (!res.ok) {
    if (res.status === 401 && auth) {
      clearToken();
      window.dispatchEvent(new Event('auth:logout'));
    }
    const fallback = res.status === 404 ? 'Recurso não encontrado.' : `Erro ${res.status} na requisição.`;
    throw new ApiError(data?.error || fallback, res.status, data?.code, data?.details);
  }
  return data;
}

export async function login(email, password) {
  const data = await request('/auth/login', { method: 'POST', body: { email, password }, auth: false });
  setToken(data.token);
  return data; 
}

export async function registrar({ full_name, email, password }) {
  const data = await request('/auth/register', {
    method: 'POST',
    body: { full_name, email, password },
    auth: false,
  });
  setToken(data.token);
  return data;
}

export const obterUsuarioAtual = () => request('/auth/me');
export const logout = () => clearToken();

export const listarConvenios = () => request('/convenios');
export const criarConvenio = (dados) => request('/convenios', { method: 'POST', body: dados });
export const atualizarConvenio = (id, dados) => request(`/convenios/${id}`, { method: 'PUT', body: dados });
export const excluirConvenio = (id) => request(`/convenios/${id}`, { method: 'DELETE' });

export const listarDocumentos = (convenioId) => request(`/convenios/${convenioId}/documentos`);
export const enviarDocumento = (dados) => request('/documentos', { method: 'POST', body: dados });
export const excluirDocumento = (id) => request(`/documentos/${id}`, { method: 'DELETE' });

export const listarSugestoes = (convenioId, etapa) =>
  request(`/convenios/${convenioId}/sugestoes${etapa ? `?etapa=${encodeURIComponent(etapa)}` : ''}`);
export const criarSugestao = (dados) => request('/sugestoes', { method: 'POST', body: dados });
export const atualizarSugestao = (id, status) => request(`/sugestoes/${id}`, { method: 'PUT', body: { status } });
export const analisarConvenio = (id, dados) => request(`/convenios/${id}/analisar`, { method: 'POST', body: dados });

export const obterRelatorioTecnico = (convenioId) => request(`/convenios/${convenioId}/relatorio-tecnico`);
export const salvarRelatorioTecnico = (convenioId, dados) => request(`/convenios/${convenioId}/relatorio-tecnico`, { method: 'PUT', body: { dados } });