import {API,matchId} from './context';

const TOKEN_KEY = 'krikbuzz.token';

async function request(path, options = {}) {
  const response = await fetch(`${API}${path}`, { headers: { 'Content-Type': 'application/json', ...options.headers }, ...options });
  const body = await response.json();
  if (!response.ok) throw Object.assign(new Error(body.error || 'Request failed'),{status:response.status});
  return body;
}
export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const saveToken = (token) => localStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);
export const login = (email, password) => request('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
export const register = (name, email, password) => request('/api/auth/register', { method: 'POST', body: JSON.stringify({ name, email, password }) });
export const currentUser = () => request('/api/auth/me', { headers: { Authorization: `Bearer ${getToken()}` } });
