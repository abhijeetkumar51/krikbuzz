import {test,expect} from '@playwright/test';
import {randomUUID} from 'node:crypto';

// Create throwaway fans only on the default local verification stack.
if (!process.env.UI_URL) test('fan account survives reload and signs in again',async({page})=>{
 const email=randomUUID()+'@example.com', password='Fan1!'+randomUUID();
 const account=page.locator('.actions button');
 await page.goto('/');
 for(const registering of [true,false]){
  await expect(account).toContainText('Sign in');
  await account.click();
  const dialog=page.getByRole('dialog');
  if(registering){
   await dialog.locator('.auth-switch').click();
   await dialog.getByLabel('Name').fill('Match Supporter');
  }
  await dialog.getByLabel('Email').fill(email);
  await dialog.getByLabel('Password').fill(password);
  await dialog.locator('.auth-submit').click();
  await expect(account).toContainText('Match Supporter');
  if(!registering) break;
  await page.reload();
  await expect(account).toContainText('Match Supporter');
  await account.click();
  await expect(page.getByRole('heading',{name:'Prediction history'})).toBeVisible();
  await expect(page.getByText('Your first prediction will appear here.')).toBeVisible();
  await page.getByRole('button',{name:'Sign out',exact:true}).click();
  await expect(account).toContainText('Sign in');
 }
});
test('live scores, navigation, saved match and keyboard sign-in',async({page},info)=>{
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/');
 await expect(page.locator('.scoreline')).toBeVisible();
 await expect(page.getByRole('status')).toContainText('Connected');
 await expect(page.locator('.feed article').first()).toBeVisible();
 const fits=async()=>expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
 await fits();
 await page.screenshot({path:info.outputPath('centre.png')});
 await page.getByRole('button',{name:'Save match'}).click();
 await page.locator('.actions button').click();
 await expect(page.getByRole('dialog')).toBeVisible();
 await page.keyboard.press('Escape');
 await expect(page.getByRole('dialog')).toHaveCount(0);
 for(const [name,selector] of [['Scorecard','.stat-table'],['Player stats','.players select'],['Analysis','.bars'],['Fan chat','.chat-form'],['Leaderboard','.leaderboard'],['Matches','.fixtures article']]){
  await page.getByRole('link',{name,exact:true}).click();
  await expect(page.locator(selector).first()).toBeVisible();
  await fits();
 }
 await page.getByRole('button',{name:'Saved',exact:true}).click();
 await expect(page.locator('.fixtures article')).toHaveCount(1);
 await page.locator('.fixtures article a').click();
 await expect(page.locator('.scoreline')).toBeVisible();
 expect(errors).toEqual([]);
});
