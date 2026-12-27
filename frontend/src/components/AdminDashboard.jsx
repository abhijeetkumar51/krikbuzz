import React, { useEffect, useState } from 'react';
import { getAdminOverview, getAdminUsers, setUserRole } from '../services/admin';

export default function AdminDashboard({ user }) {
  const [overview, setOverview] = useState(null); const [users, setUsers] = useState([]); const [error, setError] = useState('');
  useEffect(() => { if (user?.role !== 'admin') return; Promise.all([getAdminOverview(), getAdminUsers()]).then(([stats, accounts]) => { setOverview(stats); setUsers(accounts.users); }).catch((reason) => setError(reason.message)); }, [user]);
  if (user?.role !== 'admin') return null;
  async function changeRole(account, role) { try { const { user: changed } = await setUserRole(account.id, role); setUsers((current) => current.map((item) => item.id === changed.id ? { ...item, role: changed.role } : item)); } catch (reason) { setError(reason.message); } }
  return <section className="panel admin-dashboard"><div className="admin-heading"><div><h2>Admin dashboard</h2><p>Live community and match operations.</p></div><span>ADMIN</span></div>{overview && <div className="admin-stats"><div><b>{overview.users}</b><span>Users</span></div><div><b>{overview.admins}</b><span>Admins</span></div><div><b>{overview.flaggedMessages}</b><span>Flagged</span></div><div><b>{overview.match.runs}/{overview.match.wickets}</b><span>{overview.match.overs} overs</span></div></div>}<div className="admin-users"><h3>Accounts</h3>{users.map((account) => <article key={account.id}><div><b>{account.name}</b><span>{account.email}</span></div><select aria-label={`Role for ${account.name}`} value={account.role} disabled={account.id === user.id} onChange={(event) => changeRole(account, event.target.value)}><option value="fan">Fan</option><option value="admin">Admin</option></select></article>)}</div>{error && <p className="auth-error">{error}</p>}</section>;
}
