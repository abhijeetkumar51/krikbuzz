import { useEffect, useState } from 'react';
import { clearToken, currentUser, getToken, login, register, saveToken } from '../services/auth';

export function useAuth() {
  const [user, setUser] = useState(null); const [token, setToken] = useState(getToken());
  const [checking, setChecking] = useState(Boolean(getToken()));
  useEffect(() => {
    if (!getToken()) return;
    let active=true;
    currentUser().then(({user:account})=>{if(active)setUser(account)})
      .catch(error=>{if(active&&error.status===401){clearToken();setToken(null)}})
      .finally(()=>{if(active)setChecking(false)});
    return ()=>{active=false};
  }, []);
  async function authenticate(mode, fields) {
    const response = mode === 'login' ? await login(fields.email, fields.password) : await register(fields.name, fields.email, fields.password);
    saveToken(response.token); setToken(response.token); setUser(response.user); return response.user;
  }
  function logout() { clearToken(); setToken(null); setUser(null); }
  return { user, token, checking, authenticate, logout };
}
