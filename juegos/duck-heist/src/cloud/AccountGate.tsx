import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import {
  type AccountSession,type CloudConfig,type CloudConflict,
  CloudAuthError,UsernameTakenError,claimUsername,clearLocalGameData,getCachedSession,initialSync,isGuestMode,setGuestMode,
  loadCloudConfig,loginEmail,loginUsername,logoutAccount,parseAuthCallback,resendVerification,resolveConflict,
  sendPasswordReset,signUpEmail,hayGoogle,hayNube,irAGoogle,tocaOfrecerCuenta,localOwner,cacheSession,syncCurrent,updatePassword,validateEmail,validatePassword,validateSession,validateUsername,
} from './cloudClient';
import AccountFrame from './AccountFrame';
import { CuentaContexto,type Cuenta } from './cuenta';

type Mode='login'|'signup'|'recover';
type Gate='boot'|'auth'|'verify'|'username'|'reset'|'ready'|'offline'|'conflict'|'guest';

const fecha=(v:string)=>new Date(v).toLocaleString('es-MX',{day:'numeric',month:'long',hour:'numeric',minute:'2-digit'});

export default function AccountGate({children}:{children:ReactNode}){
  const audit=new URLSearchParams(window.location.search).get('auditoria')==='1';
  const [gate,setGate]=useState<Gate>(audit?'ready':'boot');
  const [mode,setMode]=useState<Mode>('login');
  const [cfg,setCfg]=useState<CloudConfig|null>(null);
  const [session,setSession]=useState<AccountSession|null>(audit?null:getCachedSession());
  const [conflict,setConflict]=useState<CloudConflict|null>(null);
  const [message,setMessage]=useState('');
  const [emailInput,setEmailInput]=useState('');
  const [loginUsernameInput,setLoginUsernameInput]=useState('');
  const [passwordInput,setPasswordInput]=useState('');
  const [usernameInput,setUsernameInput]=useState('');
  const [suggestions,setSuggestions]=useState<string[]>([]);
  const [showPassword,setShowPassword]=useState(false);
  const [resendWait,setResendWait]=useState(0);
  const [busy,setBusy]=useState(false);
  const [google,setGoogle]=useState(false);
  const syncTimer=useRef<number>(0);
  const saveDebounce=useRef<number>(0);
  const syncInFlight=useRef<Promise<boolean>|null>(null);

  useEffect(()=>{let vivo=true;if(cfg&&(gate==='auth'||gate==='guest'))void hayGoogle(cfg).then(si=>{if(vivo)setGoogle(si);});return()=>{vivo=false;};},[cfg,gate]);

  useEffect(()=>{
    if(resendWait<=0)return;
    const id=window.setInterval(()=>setResendWait(v=>Math.max(0,v-1)),1000);
    return()=>window.clearInterval(id);
  },[resendWait]);

  const enterGame=useCallback(async(c:CloudConfig,s:AccountSession)=>{
    const checked=await validateSession(c,s);
    if(!checked)throw new Error('Tu sesión venció. Inicia sesión otra vez.');
    setGuestMode(false);
    setSession(checked);
    setEmailInput(checked.email);
    if(!checked.username){setGate('username');setMessage('');return checked;}
    const result=await initialSync(c,checked);
    if(result.kind==='conflict'){setConflict(result.conflict);setGate('conflict');return checked;}
    setGate(result.kind==='offline'?'offline':'ready');
    setMessage(result.kind==='offline'?'Sin conexión: juegas con la copia de este equipo.':'');
    return checked;
  },[]);

  useEffect(()=>{
    if(audit)return;
    let alive=true;
    void (async()=>{
      const antes=getCachedSession(),c=await loadCloudConfig();if(!alive)return;
      setCfg(c);
      if(!c){setGate(isGuestMode()?'guest':'auth');setMessage('La cuenta en la nube no está disponible. Puedes jugar como invitado.');return;}
      try{
        const callback=await parseAuthCallback(c);
        if(callback){
          setSession(callback.session);setEmailInput(callback.session.email);
          if(callback.type==='recovery'){setGate('reset');setMessage('Elige una nueva contraseña.');return;}
          await enterGame(c,callback.session);return;
        }
        const cached=getCachedSession();
        if(!cached){const pide=isGuestMode()&&tocaOfrecerCuenta()&&await hayGoogle(c);if(alive)setGate(isGuestMode()&&!pide?'guest':'auth');return;}
        await enterGame(c,cached);
      }catch(e){
        // Sin señal no se puede revisar la sesión, pero la partida de este equipo es suya: se juega con ella y se guarda en la nube cuando vuelva.
        const s=getCachedSession()||antes;
        if(s?.username&&s.userId===localOwner()&&!await hayNube(c)){if(!alive)return;cacheSession(s);setSession(s);setGate('offline');setMessage('Sin conexión: juegas con la copia de este equipo.');return;}
        if(!alive)return;
        setSession(null);setGate('auth');
        setMessage(e instanceof Error?e.message:'Inicia sesión otra vez.');
      }
    })();
    return()=>{alive=false;};
  },[audit,enterGame]);

  const doSync=useCallback(async()=>{
    if(!cfg||!session||gate==='conflict'||gate==='auth'||gate==='boot'||gate==='verify'||gate==='username'||gate==='reset')return false;
    if(syncInFlight.current)return syncInFlight.current;
    const task=(async()=>{
      try{
        const active=getCachedSession()||session;
        const result=await syncCurrent(cfg,active);
        const cached=getCachedSession();if(cached)setSession(cached);
        if(result.kind==='conflict'){
          window.dispatchEvent(new Event('blur'));setConflict(result.conflict);setGate('conflict');setMessage('');
          return false;
        }
        if(result.kind==='offline'){setGate('offline');setMessage('Sin conexión: los cambios quedan guardados en este equipo.');return false;}
        setGate('ready');setMessage('Tu partida está guardada en la nube.');return true;
      }catch(e){setGate('offline');setMessage(e instanceof Error?e.message:'Sin conexión');return false;}
    })();
    syncInFlight.current=task;
    try{return await task;}finally{if(syncInFlight.current===task)syncInFlight.current=null;}
  },[cfg,session,gate]);

  useEffect(()=>{
    if(audit||!session||!cfg||(gate!=='ready'&&gate!=='offline'))return;
    syncTimer.current=window.setInterval(()=>{void doSync();},12000);
    const onHide=()=>{if(document.visibilityState==='hidden')void doSync();};
    const onOnline=()=>{void doSync();};
    const onGameSave=()=>{window.clearTimeout(saveDebounce.current);saveDebounce.current=window.setTimeout(()=>{void doSync();},700);};
    document.addEventListener('visibilitychange',onHide);
    window.addEventListener('online',onOnline);
    window.addEventListener('duckheist:save',onGameSave);
    return()=>{
      window.clearInterval(syncTimer.current);window.clearTimeout(saveDebounce.current);
      document.removeEventListener('visibilitychange',onHide);window.removeEventListener('online',onOnline);window.removeEventListener('duckheist:save',onGameSave);
    };
  },[audit,cfg,session,gate,doSync]);

  const submitAuth=async(ev:FormEvent<HTMLFormElement>)=>{
    ev.preventDefault();if(!cfg){setMessage('La nube no está configurada todavía.');return;}

    if(mode==='login'){
      const ue=validateUsername(loginUsernameInput);if(ue){setMessage(ue);return;}
      const pe=validatePassword(passwordInput);if(pe){setMessage(pe);return;}
      setBusy(true);setMessage('');
      try{const s=await loginUsername(cfg,loginUsernameInput,passwordInput);await enterGame(cfg,s);}
      catch(e){setMessage(e instanceof Error?e.message:'No se pudo acceder a la cuenta.');}
      finally{setBusy(false);}
      return;
    }

    const ee=validateEmail(emailInput);if(ee){setMessage(ee);return;}
    if(mode==='recover'){
      setBusy(true);setMessage('');
      try{await sendPasswordReset(cfg,emailInput);setMessage('Te enviamos un correo para restablecer tu contraseña. Revisa también spam.');}
      catch(e){setMessage(e instanceof Error?e.message:'No se pudo enviar el correo.');}
      finally{setBusy(false);}
      return;
    }

    const pe=validatePassword(passwordInput);if(pe){setMessage(pe);return;}
    setBusy(true);setMessage('');
    try{
      const created=await signUpEmail(cfg,emailInput,passwordInput);
      if(created.session&&created.verified){await enterGame(cfg,created.session);}
      else {setResendWait(60);setGate('verify');setMessage('');}
    }catch(e){setMessage(e instanceof Error?e.message:'No se pudo crear la cuenta.');}
    finally{setBusy(false);}
  };

  const checkVerification=async()=>{
    if(!cfg)return;setBusy(true);setMessage('Comprobando correo…');
    try{const s=await loginEmail(cfg,emailInput,passwordInput);await enterGame(cfg,s);}
    catch(e){
      const unverified=e instanceof CloudAuthError&&(e.code==='email_not_confirmed'||/confirm/i.test(e.message));
      setMessage(unverified?'Todavía no aparece como verificado. Abre el enlace del correo y vuelve a intentar.':e instanceof Error?e.message:'No se pudo verificar.');
    }finally{setBusy(false);}
  };
  useEffect(()=>{
    if(audit||gate!=='verify'||!cfg||!emailInput||!passwordInput)return;
    const onReturn=()=>{
      if(document.visibilityState==='visible'&&!busy)void checkVerification();
    };
    window.addEventListener('focus',onReturn);
    document.addEventListener('visibilitychange',onReturn);
    return()=>{
      window.removeEventListener('focus',onReturn);
      document.removeEventListener('visibilitychange',onReturn);
    };
  },[audit,gate,cfg,emailInput,passwordInput,busy]);

  const resend=async()=>{
    if(!cfg||resendWait>0)return;setBusy(true);
    try{await resendVerification(cfg,emailInput);setResendWait(60);setMessage('Correo de verificación reenviado. Revisa también spam.');}
    catch(e){setMessage(e instanceof Error?e.message:'No se pudo reenviar.');}
    finally{setBusy(false);}
  };
  const submitUsername=async(ev:FormEvent<HTMLFormElement>)=>{
    ev.preventDefault();if(!cfg||!session)return;
    const ue=validateUsername(usernameInput);if(ue){setMessage(ue);return;}
    setBusy(true);setMessage('');
    try{
      const next=await claimUsername(cfg,getCachedSession()||session,usernameInput);
      setSession(next);setSuggestions([]);await enterGame(cfg,next);
    }catch(e){
      if(e instanceof UsernameTakenError){setSuggestions(e.suggestions);setMessage(e.message);}
      else setMessage(e instanceof Error?e.message:'No se pudo guardar el usuario.');
    }finally{setBusy(false);}
  };
  const submitReset=async(ev:FormEvent<HTMLFormElement>)=>{
    ev.preventDefault();if(!cfg||!session)return;
    const pe=validatePassword(passwordInput);if(pe){setMessage(pe);return;}
    setBusy(true);
    try{await updatePassword(cfg,session,passwordInput);setMessage('Contraseña actualizada.');await enterGame(cfg,session);}
    catch(e){setMessage(e instanceof Error?e.message:'No se pudo actualizar la contraseña.');}
    finally{setBusy(false);}
  };

  const choose=async(choice:'remote'|'local')=>{
    if(!cfg||!session||!conflict)return;setBusy(true);
    try{await resolveConflict(cfg,getCachedSession()||session,conflict,choice);setConflict(null);setGate('ready');setMessage(choice==='remote'?'Partida de la nube cargada.':'Este equipo reemplazó la copia de la nube.');}
    catch(e){setMessage(e instanceof Error?e.message:'No se pudo resolver el conflicto.');}
    finally{setBusy(false);}
  };
  const playAsGuest=()=>{setGuestMode(true);setMessage('');setGate('guest');};
  const leaveGuest=(next:Mode)=>{
    setMode(next);setGate('auth');
    setMessage(next==='signup'?'Tu partida de invitado se pasa a tu cuenta nueva.':'Si tu cuenta ya tiene una partida, te preguntamos con cuál sigues.');
  };
  const signOut=async()=>{
    if(!cfg||!session)return;
    setBusy(true);setMessage('Guardando antes de cerrar sesión…');
    const ok=await doSync();if(!ok){setBusy(false);setMessage('No cerramos la sesión porque falta guardar tu partida en la nube.');return;}
    try{
      await logoutAccount(cfg,getCachedSession()||session);clearLocalGameData();
      setSession(null);setGate('auth');setMode('login');setEmailInput('');setLoginUsernameInput('');setPasswordInput('');setUsernameInput('');setSuggestions([]);setMessage('Sesión cerrada.');
    }catch(e){setMessage(e instanceof Error?e.message:'No se pudo cerrar sesión.');}
    finally{setBusy(false);}
  };

  if(audit)return <>{children}</>;
  if(gate==='boot')return <AccountFrame title="Abriendo la guarida" subtitle="Un momento, estamos trayendo tu partida."><div className="vg-account-loader"><span /></div></AccountFrame>;

  if(gate==='auth')return (
    <AccountFrame
      title={mode==='signup'?'Crea tu cuenta':mode==='recover'?'Recupera tu cuenta':'Entra a la guarida'}
      subtitle={mode==='signup'?'Te mandamos un correo para confirmar y luego eliges tu usuario.':mode==='recover'?'Escribe el correo de tu cuenta y te mandamos un enlace.':'Con tu cuenta sigues tu partida en cualquier equipo.'}
    >
      <div className="vg-acceso-forma">
      <div className="vg-account-tabs">
        <button className={mode==='login'?'is-active':''} onClick={()=>{setMode('login');setMessage('');}}>Entrar</button>
        <button className={mode==='signup'?'is-active':''} onClick={()=>{setMode('signup');setMessage('');}}>Crear cuenta</button>
        <button className={mode==='recover'?'is-active':''} onClick={()=>{setMode('recover');setMessage('');}}>Recuperar</button>
      </div>
      <form className="vg-account-form" onSubmit={submitAuth}>
        {mode==='login'
          ? <label>Tu usuario<input name="username" autoComplete="username" maxLength={20} placeholder="PatoLadron" value={loginUsernameInput} onChange={e=>setLoginUsernameInput(e.target.value)} required /></label>
          : <label>Tu correo<input name="email" type="email" autoComplete="email" maxLength={254} placeholder="tu@correo.com" value={emailInput} onChange={e=>setEmailInput(e.target.value)} required /></label>}
        {mode!=='recover'&&<PasswordField value={passwordInput} onChange={setPasswordInput} show={showPassword} onToggle={()=>setShowPassword(v=>!v)} autoComplete={mode==='login'?'current-password':'new-password'} />}
        <button className="vg-account-primary" disabled={busy||!cfg}>{busy?'Un momento…':mode==='signup'?'Crear mi cuenta':mode==='recover'?'Mandarme el correo':'Entrar'}</button>
      </form>
      {message&&<p className="vg-account-message" role="status">{message}</p>}
      </div>
      <div className="vg-acceso-invitado">
      {google&&<div className="vg-acceso-google"><button type="button" className="vg-account-primary vg-google" onClick={irAGoogle}><LogoGoogle />Entrar con Google</button><div className="vg-guest-divider" aria-hidden="true"><span>o con tu usuario</span></div></div>}
      <div className="vg-guest-divider" aria-hidden="true"><span>o</span></div>
      <button type="button" className="vg-account-secondary vg-guest-button" disabled={busy} onClick={playAsGuest}>{google?'Ahora no, jugar como invitado':'Jugar como invitado'}</button>
      <p className="vg-account-note">Sin registro. Tu partida se queda en este equipo y luego la puedes pasar a una cuenta.</p>
      </div>
    </AccountFrame>
  );

  if(gate==='verify')return (
    <AccountFrame title="Revisa tu correo" subtitle={<>Mandamos un enlace a <strong>{emailInput}</strong>. Ábrelo y después eliges tu usuario.</>}>
      <svg className="vg-verify-mark" viewBox="0 0 18 12" shapeRendering="crispEdges" aria-hidden="true"><path fill="#1d1026" d="M0 0h18v12H0z"/><path fill="#fff3d8" d="M1 1h16v10H1z"/><path fill="#1d1026" d="M1 1h2v1h2v1h2v1h4V3h2V2h2V1h2v1h-1v1h-2v1h-2v1h-2v1H8V5H6V4H4V3H2V2H1z"/><path fill="#ff8a7a" d="M8 7h2v2H8z"/></svg>
      <p className="vg-account-note vg-verify-help">Al volver a esta pestaña lo revisamos solos. Si no pasa nada, usa el botón.</p>
      <button className="vg-account-primary" disabled={busy} onClick={()=>void checkVerification()}>{busy?'Revisando…':'Ya abrí el enlace'}</button>
      <button className="vg-account-secondary" disabled={busy||resendWait>0} onClick={()=>void resend()}>{resendWait>0?`Mandarlo otra vez en ${resendWait} s`:'Mandarlo otra vez'}</button>
      <button className="vg-account-link" onClick={()=>{setGate('auth');setMode('login');setMessage('');}}>Usar otro correo</button>
      {message&&<p className="vg-account-message" role="status">{message}</p>}
    </AccountFrame>
  );

  if(gate==='username')return (
    <AccountFrame title="Elige tu usuario" subtitle="Con este nombre entras y así te ven en Velcore Games.">
      <div className="vg-verified-email"><span>Correo confirmado</span><strong>{session?.email}</strong></div>
      <form className="vg-account-form" onSubmit={submitUsername}>
        <label>Tu usuario<input name="username" autoComplete="username" maxLength={20} placeholder="PatoLadron" value={usernameInput} onChange={e=>{setUsernameInput(e.target.value);setSuggestions([]);}} required /></label>
        {message&&<p className="vg-account-message" role="status">{message}</p>}
        {suggestions.length>0&&<div className="vg-username-suggestions"><span>Estos están libres:</span>{suggestions.map(name=><button type="button" key={name} onClick={()=>{setUsernameInput(name);setSuggestions([]);setMessage('Ese nombre está libre.');}}>{name}</button>)}</div>}
        <button className="vg-account-primary" disabled={busy}>{busy?'Guardando…':'Quedarme con este'}</button>
      </form>
      {!message&&<p className="vg-account-note">No se repiten. Si ya está ocupado, te sugerimos otros parecidos.</p>}
    </AccountFrame>
  );

  if(gate==='reset')return (
    <AccountFrame title="Contraseña nueva" subtitle="El enlace funcionó. Escribe la contraseña que vas a usar desde ahora.">
      <form className="vg-account-form" onSubmit={submitReset}>
        <PasswordField value={passwordInput} onChange={setPasswordInput} show={showPassword} onToggle={()=>setShowPassword(v=>!v)} autoComplete="new-password" label="Contraseña nueva" />
        <button className="vg-account-primary" disabled={busy}>{busy?'Guardando…':'Guardar contraseña'}</button>
      </form>
      {message&&<p className="vg-account-message" role="status">{message}</p>}
    </AccountFrame>
  );

  if(gate==='conflict'&&conflict)return (
    <AccountFrame title="¿Con cuál partida sigues?" subtitle="La de este equipo y la de la nube no son iguales. La que no elijas se pierde.">
      <div className="vg-conflict-grid">
        <button disabled={busy} onClick={()=>void choose('remote')}><strong>La de la nube</strong><span>Si vienes de jugar en otro equipo.</span><small>{conflict.remoteUpdatedAt?fecha(conflict.remoteUpdatedAt):'Sin fecha'}</small></button>
        <button disabled={busy} onClick={()=>void choose('local')}><strong>La de este equipo</strong><span>Reemplaza a la de la nube.</span><small>{conflict.local.savedAt?fecha(conflict.local.savedAt):'Sin fecha'}</small></button>
      </div>
      {message&&<p className="vg-account-message" role="status">{message}</p>}
    </AccountFrame>
  );

  // La cuenta se ve en la guarida y en Ajustes; durante el atraco no estorba.
  const cuenta:Cuenta|null=session||gate==='guest'?{
    estado:!session?'invitado':gate==='offline'?'sin-conexion':'cuenta',
    nombre:session?.username||'Invitado',correo:session?.email||'',mensaje:!session?'':gate==='offline'&&!navigator.onLine?'Se guarda en la nube en cuanto vuelva la conexión.':message,ocupado:busy,
    sincronizar:()=>{setBusy(true);void doSync().finally(()=>setBusy(false));},cerrarSesion:()=>void signOut(),
    crearCuenta:()=>leaveGuest('signup'),entrar:()=>leaveGuest('login'),google:!session&&google?irAGoogle:undefined,
  }:null;
  return <CuentaContexto.Provider value={cuenta}>{children}</CuentaContexto.Provider>;
}

function PasswordField({value,onChange,show,onToggle,autoComplete,label='Contraseña'}:{value:string;onChange:(v:string)=>void;show:boolean;onToggle:()=>void;autoComplete:string;label?:string}){
  return <label>{label}<span className="vg-password-field"><input name="password" type={show?'text':'password'} autoComplete={autoComplete} minLength={10} maxLength={128} value={value} onChange={e=>onChange(e.target.value)} required /><button type="button" className="vg-password-toggle" onClick={onToggle} aria-label={show?'Ocultar contraseña':'Ver contraseña'}>{show?'Ocultar':'Ver'}</button></span></label>;
}

const LogoGoogle=()=><svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>;
