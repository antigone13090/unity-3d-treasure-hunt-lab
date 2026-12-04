import {test,expect} from '@playwright/test';

test('WebGL, chemin Pages, mouvement, console et navigation persistante',async({page})=>{
  const errors:string[]=[];
  page.on('pageerror',err=>errors.push(err.message));
  page.on('response',res=>{if(res.status()>=400)errors.push(res.url());});
  await page.goto('./');
  await expect(page.getByLabel('Scène 3D interactive')).toBeVisible();
  expect(await page.locator('canvas').evaluate((canvas:HTMLCanvasElement)=>Boolean(canvas.getContext('webgl2')))).toBe(true);
  await page.getByRole('button',{name:'▶ Jouer'}).click();
  await page.keyboard.down('z');
  await expect(page.getByText('Trigger · pièce collectée')).toBeVisible({timeout:10000});
  await page.keyboard.up('z');
  await page.getByRole('link',{name:/Déplacer le personnage/}).click();
  await expect(page.getByRole('heading',{name:'Déplacer le personnage'})).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading',{name:'Déplacer le personnage'})).toBeVisible();
  expect(errors).toEqual([]);
});

test('mission validée et progression restaurée',async({page})=>{
  await page.goto('./');
  await page.getByRole('button',{name:'Arbre arbre-0-0',exact:true}).click();
  await page.getByRole('textbox',{name:'Exercice C#'}).fill('GameObject joueur;');
  await page.getByRole('radio',{name:'Hierarchy'}).check();
  await page.getByRole('button',{name:'Valider la mission'}).click();
  await expect(page.getByRole('status')).toHaveText('Mission validée dans le simulateur.');
  await page.reload();await expect(page.getByText('1 / 10 missions')).toBeVisible();
});

test('construction, transformations, sauvegarde et import/export',async({page})=>{
  await page.goto('./');
  await page.getByRole('button',{name:'Construction',exact:true}).click();
  const before=await page.locator('.hierarchy button').count();
  await page.getByRole('button',{name:'Ajouter',exact:true}).click();
  await page.getByRole('button',{name:'Inspecteur',exact:true}).click();
  await page.getByRole('spinbutton',{name:'position X'}).fill('5');
  await page.getByRole('button',{name:'Construction',exact:true}).click();
  await page.getByRole('button',{name:'Sauvegarder',exact:true}).click();
  const result=page.waitForEvent('download');
  await page.getByRole('button',{name:'Exporter JSON'}).click();
  const file=await result;
  await page.reload();
  await page.getByRole('button',{name:'Construction',exact:true}).click();
  await expect(page.locator('.hierarchy button')).toHaveCount(before+1);
  await page.getByRole('button',{name:'Charger',exact:true}).click();
  await expect(page.getByRole('status')).toHaveText('Niveau chargé.');
  await page.locator('input[type=file]').setInputFiles(await file.path());
  await expect(page.getByRole('status')).toHaveText('Niveau importé.');
});

test('téléchargements élèves sous la base Pages, corrigé absent',async({page,request})=>{
  await page.goto('./#mission-6');
  for(const name of ['Key.cs','Door.cs','Mission6.cs','Projet Unity']){
    const href=await page.getByRole('link',{name,exact:true}).getAttribute('href');
    expect(href).toMatch(/^\/unity-3d-treasure-hunt-lab\//);
    const response=await request.get(href!);
    expect(response.ok()).toBe(true);
    expect((await response.body()).length).toBeGreaterThan(30);
  }
  expect(await page.getByRole('link',{name:/corrigé/i}).count()).toBe(0);
});
