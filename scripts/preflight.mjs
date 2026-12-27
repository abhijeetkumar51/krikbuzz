import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {parseEnv} from 'node:util';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';

const cwd=resolve(fileURLToPath(new URL('../', import.meta.url)));
const git=(...args)=>execFileSync('git',['-c','safe.directory='+cwd.replaceAll('\\','/'),...args],{cwd,encoding:'utf8'});
const files=new Set(git('ls-files','--cached','--others','--exclude-standard','-z').split('\0'));
const issues=[];
for(const file of files){
 const name=file.split('/').pop();
 if((/^\.env($|\.)/i.test(name)&&!['.env.example','.env.production.example'].includes(name))||
    /\.(pem|key|dump|pfx|p12|bak)$/i.test(name)||/^backup.*\.sql$/i.test(name))
  issues.push('Check sensitive file in Git selection: '+file);
}
for(const path of ['.github/workflows/ci.yml','.env.production.example','docker-compose.prod.yml',
 'nginx/nginx.conf','backend/Dockerfile','frontend/Dockerfile','frontend/package-lock.json','backend/package-lock.json']){
 if(!files.has(path))issues.push('Missing release file: '+path);
}
const args=process.argv.slice(2);
if(args.length){
 if(args.length!==2||args[0]!=='--env')throw Error('Usage: node scripts/preflight.mjs [--env .env.production]');
 const env=parseEnv(readFileSync(args[1],'utf8'));
 for(const key of ['JWT_SECRET','POSTGRES_PASSWORD']){
  const value=env[key]||'';
  if(value.length<32||new Set(value).size<8||/replace|example|password|change.?me/i.test(value))
   issues.push('Generate a fresh random value for '+key);
 }
 if(env.JWT_SECRET===env.POSTGRES_PASSWORD)issues.push('Use distinct credentials');
 if(!/^[\w.~-]+$/.test(env.POSTGRES_PASSWORD||''))issues.push('Use URL-safe database password characters');
 try{
  const u=new URL(env.CORS_ORIGIN);
  if(u.protocol!=='https:'||u.origin!==env.CORS_ORIGIN||!u.hostname.includes('.')||
     /(\.example|\.localhost|\.invalid|\.test|\.local|\.|^127\..*|^0\.0\.0\.0)$/.test(u.hostname))throw Error();
 }catch{issues.push('Set CORS_ORIGIN to the exact public HTTPS origin without a trailing slash')}
 for(const key of ['HTTP_PORT','WS_IP_LIMIT']){
  const value=env[key];
  if(value!==undefined&&(!/^[1-9]\d*$/.test(value)||!Number.isSafeInteger(Number(value))||
      (key==='HTTP_PORT'&&Number(value)>65535)))issues.push('Invalid '+key);
 }
 if(env.GROQ_MODERATION_ENABLED==='true'&&!env.GROQ_API_KEY?.trim())issues.push('Missing moderation key');
}
if(issues.length){console.error(issues.join('\n')); process.exitCode=1}
else console.log(args.length?'Release files and environment format passed':'Release file checks passed. Production values not checked.');
