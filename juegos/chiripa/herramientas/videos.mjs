// Graba los tres videos de la página de Chiripa: el juego que está en línea, jugándose solo 12 segundos en un celular.
// Uso: NODE_PATH=$(npm root -g) node juegos/chiripa/herramientas/videos.mjs <carpeta de trabajo>. Deja ahí los mp4; si gustan, van a sitio/media/chiripa (súbeles el número).
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';

const { chromium, devices } = createRequire(import.meta.url)('playwright'), S = process.argv[2], b = await chromium.launch();
await Promise.all([['cuatro',{nivel:'facil'}],['solitario',{nivel:'facil'}],['piedad',{nivel:'facil',gente:'3'}]].map(async([id,o])=>{
 const c=await b.newContext({viewport:{width:390,height:780},deviceScaleFactor:2,hasTouch:true,isMobile:true,userAgent:devices['Pixel 7'].userAgent,serviceWorkers:'block'}),p=await c.newPage();
 await p.addInitScript(([id,o])=>{localStorage.vg_ahora_no_chiripa=4e12;localStorage.ch_opciones=JSON.stringify({[id]:o});let n=id==='piedad'?77:20270101;Math.random=()=>{n=(n*1664525+1013904223)>>>0;return n/2**32}},[id,o]);
 await p.goto(`https://velcoregames.com/chiripa/?juego=${id}`);await p.waitForTimeout(600);
 const d=`${S}/vid/${id}`;fs.rmSync(d,{recursive:true,force:true});fs.mkdirSync(d,{recursive:true});const cdp=await c.newCDPSession(p),f=[];
 cdp.on('Page.screencastFrame',e=>{const n=`${d}/${String(f.length).padStart(4,'0')}.jpg`;fs.writeFileSync(n,Buffer.from(e.data,'base64'));f.push([n,e.metadata.timestamp]);cdp.send('Page.screencastFrameAck',{sessionId:e.sessionId}).catch(()=>{})});
 await p.locator('.pie .boton').click();await p.waitForTimeout(id==='cuatro'?900:300);
 await cdp.send('Page.startScreencast',{format:'jpeg',quality:88,maxWidth:780,maxHeight:1560});
 const t0=Date.now();while(Date.now()-t0<14000){await p.evaluate(id=>{const q=t=>[...document.querySelectorAll(t)].filter(x=>!x.disabled);
  const h=q('.hoja .colores button,.hoja .columna .boton');if(h.length)return h[0].click();
  if(id==='piedad'){const u=q('.mesa-solo button').find(x=>/^¡Última/.test(x.textContent));if(u)u.click();const l=q('.manita [data-sirve]');if(l.length)l.at(-1).click();else if(q('.manita[data-turno]').length)q('.monton')[0]?.click();return}
  if(id==='cuatro'){if((window.cu=(window.cu??0)+1)%4)return;const l=q('main.solo button').filter(x=>!x.closest('.solo-arriba,.mandos-solo'));l[[3,2,3,4,2,5,1,4,6,0][window.co=((window.co??-1)+1)%10]%l.length]?.click();return}
  if(id==='solitario'){const c=document.querySelector('.soli-c[data-pista]'),h=document.querySelector('.soli-hueco[data-pista]');if(window.ya&&h){window.ya=0;return h.click()}if(c){window.ya=1;return c.click()}window.ya=0;if(h)return h.click();}
  const k=[...document.querySelectorAll('main.solo [data-pista]')].filter(n=>n.getBoundingClientRect().width);window.paso??=0;
  const pista=q('main.solo button').find(x=>/Pista/.test(x.textContent));
  if(k.length){const de=k.find(n=>n.dataset.pista==='de'),a=k.find(n=>n.dataset.pista==='a');const t=de&&a?(window.paso++%2?a:de):k[0];(t.closest('button')??t).click();return}
  window.paso=0;pista?.click()},id);await p.waitForTimeout(id==='piedad'?700:420)}
 await cdp.send('Page.stopScreencast');await p.screenshot({path:`${S}/vid/${id}-fin.png`});
 fs.writeFileSync(`${d}/l.txt`,f.map(([n,t],i)=>`file '${n}'\nduration ${Math.max(.01,(f[i+1]?.[1]??t+.1)-t).toFixed(4)}`).join('\n'));
 execFileSync('ffmpeg',['-y','-loglevel','error','-f','concat','-safe','0','-i',`${d}/l.txt`,'-vf','fps=24,scale=440:-2','-t','12','-c:v','libx264','-profile:v','main','-pix_fmt','yuv420p','-crf','29','-preset','slow','-movflags','+faststart','-an',`${S}/vid/juega-${id}-v1.mp4`]);
 console.log(id,f.length,fs.statSync(`${S}/vid/juega-${id}-v1.mp4`).size);await c.close()}));await b.close()
