const selected=new URLSearchParams(location.search).get('match');
export const matchId=selected&&/^[a-z0-9][a-z0-9-]{1,48}$/.test(selected)?selected:'demo';
export const API=import.meta.env.VITE_API_URL||(import.meta.env.PROD?'':'http://localhost:5000');
export const WS=import.meta.env.VITE_WS_URL||(import.meta.env.PROD?location.origin.replace(/^http/,'ws'):'ws://localhost:5000');
