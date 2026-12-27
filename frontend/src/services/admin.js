import { getToken } from './auth';
import {API} from './context';
async function request(path, options = {}) {
  const response = await fetch(`${API}${path}`, { ...options, headers: { Authorization: `Bearer ${getToken()}`, ...options.headers } });
  if (response.status === 204) return null;
  const body = await response.json(); if (!response.ok) throw new Error(body.error || 'Admin request failed'); return body;
}
export const getFlaggedMessages = () => request('/api/admin/chat/flagged');
export const approveMessage = (id) => request(`/api/admin/chat/${id}/approve`, { method: 'POST' });
export const rejectMessage = (id) => request(`/api/admin/chat/${id}`, { method: 'DELETE' });
export const getAdminOverview = () => request('/api/admin/overview');
export const getAdminUsers = () => request('/api/admin/users');
export const setUserRole = (id, role) => request(`/api/admin/users/${id}/role`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ role }) });
export const createFixture=body=>request('/api/admin/matches',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
export const controlFixture=(id,op)=>request('/api/admin/matches/'+id+'/'+op,{method:'POST'});
