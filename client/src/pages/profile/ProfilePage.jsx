import {useEffect,useState} from 'react';
import ModuleLayout from '../../components/management/ModuleLayout';
import RoleGate from '../../components/management/RoleGate';
import {api,fromTags,messageOf,toTags} from '../../components/management/api';

function Profile({account}){
 const [name,setName]=useState(account.name||''),[dietary,setDietary]=useState(fromTags(account.preferences?.dietary)),[cuisines,setCuisines]=useState(fromTags(account.preferences?.favoriteCuisines));
 const [spice,setSpice]=useState(account.preferences?.spiceTolerance||'medium'),[reviews,setReviews]=useState([]),[status,setStatus]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 useEffect(()=>{api.get('/profile/reviews').then(r=>setReviews(r.data.reviews)).catch(e=>setError(messageOf(e)));},[]);
 async function save(event){event.preventDefault();setBusy(true);setStatus('');setError('');try{
  const {data}=await api.patch('/profile',{name,preferences:{dietary:toTags(dietary),favoriteCuisines:toTags(cuisines),spiceTolerance:spice}});setStatus(data.message);
 }catch(e){setError(messageOf(e));}finally{setBusy(false)}}
 return <ModuleLayout title="My profile" description="Your account details, food preferences and past reviews.">
  {status&&<div className="mm-success" role="status">{status}</div>}{error&&<div className="mm-error" role="alert">{error}</div>}
  <p className="mm-muted">You are signed in as {{user:'a Registered User',owner:'a Restaurant account',admin:'an Admin'}[account.role]||account.role}.</p>
  <div className="mm-columns"><section className="mm-card"><h2>Account settings</h2><form className="mm-form" onSubmit={save}>
   <label>Full name<input value={name} onChange={e=>setName(e.target.value)} required/></label>
   <label>Email (managed by authentication)<input value={account.email} readOnly/></label>
   <label>Role<input value={{user:'Registered User',owner:'Restaurant',admin:'Admin'}[account.role]||account.role} readOnly/></label>
   <label>Dietary preferences (comma-separated)<input placeholder="vegetarian, halal" value={dietary} onChange={e=>setDietary(e.target.value)}/></label>
   <label>Favourite cuisines (comma-separated)<input placeholder="Pakistani, Italian" value={cuisines} onChange={e=>setCuisines(e.target.value)}/></label>
   <label>Spice tolerance<select value={spice} onChange={e=>setSpice(e.target.value)}>{['mild','medium','spicy','extra-spicy'].map(x=><option key={x}>{x}</option>)}</select></label>
   <button className="mm-button" disabled={busy}>Save preferences</button>
  </form><p className="mm-muted">Passwords and login are managed in the authentication module, not this profile form.</p></section>
  <section className="mm-card"><h2>My review history</h2><p className="mm-muted">Your latest 100 dish reviews.</p>
   {reviews.length===0&&<p>No reviews yet.</p>}
   {reviews.map(r=><article key={r._id} className="mm-report"><div><b>{r.dish?.name||'Dish removed'} · {r.rating} / 5</b><p>{r.comment}</p><small>{r.dish?.restaurant?.name||''} · {new Date(r.createdAt).toLocaleDateString()}</small></div></article>)}
  </section></div>
 </ModuleLayout>;
}
export default function ProfilePage(){return <RoleGate>{account=><Profile account={account}/>}</RoleGate>}
