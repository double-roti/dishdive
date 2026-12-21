import {useState} from 'react';
import {useNavigate} from 'react-router-dom';
import ModuleLayout from '../../components/management/ModuleLayout';
import {api,messageOf} from '../../components/management/api';

export default function ModuleDemoLogin(){
 const navigate=useNavigate();
 const [email,setEmail]=useState('malaika-owner-demo@dishdive.invalid'),[password,setPassword]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 async function login(event){event.preventDefault();setBusy(true);setError('');try{
  const {data}=await api.post('/module-demo/login',{email,password});
  localStorage.setItem('token',data.token);
  window.location.assign(data.user?.role==='admin'?'/admin':'/owner'); // full reload so the app reads the new login
 }catch(e){setError(messageOf(e))}finally{setBusy(false)}}
 return <ModuleLayout title="Module test login" description="For local development only, until the regular DISHDIVE authentication pages are integrated.">
  <section className="mm-card mm-login"><h2>Owner / admin test account</h2>
    <p className="mm-muted">This route is disabled in production. It uses the demo users you explicitly create in the setup guide. Real users should sign in through Ayaan's authentication module.</p>
    {error&&<div role="alert" className="mm-error">{error}</div>}
    <form className="mm-form" onSubmit={login}><label>Email<input required type="email" value={email} onChange={e=>setEmail(e.target.value)}/></label><label>Password<input required type="password" value={password} onChange={e=>setPassword(e.target.value)}/></label><button disabled={busy} className="mm-button">Sign in</button></form>
    <button className="mm-ghost" type="button" onClick={()=>setEmail('malaika-admin-demo@dishdive.invalid')}>Switch to admin email</button>
    <p className="mm-muted">Already using the team login? You don't need this page; its JWT token is read from the same <code>localStorage.token</code> key as the existing Axios helper.</p>
  </section>
 </ModuleLayout>;
}
