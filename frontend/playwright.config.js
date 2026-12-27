import {defineConfig} from '@playwright/test';
export default defineConfig({
 testDir:'./e2e', timeout:60000, expect:{timeout:12000},workers:2,
 use:{baseURL:process.env.UI_URL||'http://127.0.0.1:18088',channel:process.platform==='win32'?'chrome':undefined, screenshot:'only-on-failure'},
 projects:[320,390,768,1440].map(width=>({name:'width-'+width,use:{viewport:{width,height:width<600?844:960}}}))
});
