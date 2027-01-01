// Uso: node solo.cjs salida id[:k=v,k=v] [ancho] [alto] [pasos js]
const { chromium } = require('playwright'); const S=process.env.S || '.';
(async () => {
  const [sal, q, w='390', h='844', ...resto] = process.argv.slice(2), [id, o=''] = q.split(':');
  const b = await chromium.launch(), c = await b.newContext({ viewport:{width:+w,height:+h}, deviceScaleFactor:1, hasTouch:true, isMobile:true, userAgent:'Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 Chrome/143.0.0.0 Mobile Safari/537.36' });
  const p = await c.newPage(); const mal=[]; p.on('pageerror', e=>mal.push('ERR '+e.message)); p.on('console', m=>{ if(m.type()==='error') mal.push('CON '+m.text().slice(0,300)); });
  await p.route(/supabase\.co/, r=>r.abort());
  await p.goto('http://127.0.0.1:5199/zafo/');
  const op = Object.fromEntries(o.split(',').filter(Boolean).map(x=>x.split('=')));
  await p.evaluate(([id,op])=>{ localStorage.setItem('mdu_solo_op', JSON.stringify({[id]:op})); }, [id,op]);
  await p.goto('http://127.0.0.1:5199/zafo/?solo'+(id==='menu'?'':'='+id)); await p.waitForTimeout(700);
  const foto = async n => { await p.screenshot({ path:`${S}/cap/${sal}${n?'-'+n:''}.png` }); };
  const jugar = async () => { await p.locator('.pie .boton').click(); await p.waitForTimeout(900); };
  try { if (resto.length) await (new Function('p','foto','jugar','mal',`return (async()=>{${resto.join(' ')}})()`))(p,foto,jugar,mal); else { await foto(); } } catch(e) { mal.push('PASO '+e.message.slice(0,500)); await foto('mal'); }
  const sobra = await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth); if (sobra>0) mal.push('se sale '+sobra);
  console.log(sal, mal.length?mal.join('\n'):'ok', 'alto', await p.evaluate(()=>document.documentElement.scrollHeight)); await b.close();
})();
