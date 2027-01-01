// Abre un juego con una partida puesta a mano: node estado.cjs <salida> <id> '<op json>' '<e json>' [ancho] [alto] [pasos]
const { chromium } = require('playwright'); const [,, sal, id, op, e, w='360', h='640', pasos=''] = process.argv;
(async()=>{ const b=await chromium.launch(), c=await b.newContext({viewport:{width:+w,height:+h},hasTouch:true,isMobile:true,deviceScaleFactor:1.5,userAgent:'Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 Chrome/143.0.0.0 Mobile Safari/537.36'}), p=await c.newPage(); p.on('pageerror',x=>console.log('ERR',x.message));
await p.addInitScript(([id,op,e])=>{ if(!sessionStorage.x){ sessionStorage.x=1; localStorage.setItem('mdu_solo_'+id,JSON.stringify({v:1,op:JSON.parse(op),e:JSON.parse(e),seg:5})); localStorage.setItem('mdu_solo_op',JSON.stringify({[id]:JSON.parse(op)})); } },[id,op,e]);
await p.goto('http://127.0.0.1:5199/zafo/?solo='+id); await p.locator('.boton.verde').first().click(); await p.waitForTimeout(900);
if(pasos){ const A=Object.getPrototypeOf(async function(){}).constructor; await new A('p',pasos)(p); }
console.log(sal,'alto',await p.evaluate(()=>document.documentElement.scrollHeight),'ancho',await p.evaluate(()=>document.documentElement.scrollWidth)); await p.screenshot({path:`cap/${sal}.png`,fullPage:true}); await b.close(); })();
