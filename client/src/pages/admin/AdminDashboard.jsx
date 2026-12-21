import {useCallback,useEffect,useState} from 'react';
import ModuleLayout from '../../components/management/ModuleLayout';
import RoleGate from '../../components/management/RoleGate';
import {api,messageOf} from '../../components/management/api';
import AdminDishes from './AdminDishes';

function Dashboard({account}){
 const [stats,setStats]=useState({}),[restaurants,setRestaurants]=useState([]),[reports,setReports]=useState([]),[users,setUsers]=useState([]);
 const [tab,setTab]=useState('restaurants'),[query,setQuery]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[status,setStatus]=useState('');
 const load=useCallback(async(search='')=>{
  const [a,b,c,d]=await Promise.all([
   api.get('/admin/overview'),api.get('/admin/restaurants'),api.get('/admin/reports'),api.get('/admin/users',{params:{search}})
  ]);
  setStats(a.data.stats);setRestaurants(b.data.restaurants);setReports(c.data.reviews);setUsers(d.data.users);
 },[]);
 useEffect(()=>{load().catch(e=>setError(messageOf(e)));},[load]);
 async function action(fn){setBusy(true);setError('');setStatus('');try{const r=await fn();setStatus(r.data?.message||'Saved.');await load(query);}catch(e){setError(messageOf(e));}finally{setBusy(false)}}
 async function approve(r,value){await action(()=>api.patch(`/admin/restaurants/${r._id}/approval`,{isApproved:value}));}
 async function dismiss(r){await action(()=>api.patch(`/admin/reviews/${r._id}/dismiss`));}
 async function removeReview(r){if(!window.confirm('Permanently delete this review and recalculate rating?'))return;await action(()=>api.delete(`/admin/reviews/${r._id}`,{data:{confirmation:'DELETE'}}));}
 async function setBan(u,value){if(!window.confirm(`${value?'Suspend':'Restore'} account ${u.email}?`))return;await action(()=>api.patch(`/admin/users/${u._id}/ban`,{isBanned:value}));}
 async function search(event){event.preventDefault();setBusy(true);try{const {data}=await api.get('/admin/users',{params:{search:query}});setUsers(data.users);}catch(e){setError(messageOf(e));}finally{setBusy(false)}}
 return <ModuleLayout title="Admin moderation" description={`Signed in as ${account.name}. Review restaurants, reported feedback, and user accounts.`}>
  {status&&<div className="mm-success" role="status">{status}</div>}{error&&<div className="mm-error" role="alert">{error}</div>}
  <div className="mm-stats"><div><b>{stats.pending??'—'}</b><span>Pending restaurants</span></div><div><b>{stats.reported??'—'}</b><span>Reported reviews</span></div><div><b>{stats.users??'—'}</b><span>Registered users</span></div><div><b>{stats.dishes??'—'}</b><span>Total dishes</span></div></div>
  <div className="mm-tabs" role="tablist" aria-label="Moderation sections">
    <button type="button" role="tab" aria-selected={tab==='restaurants'} onClick={()=>setTab('restaurants')}>Restaurants ({restaurants.length})</button>
    <button type="button" role="tab" aria-selected={tab==='dishes'} onClick={()=>setTab('dishes')}>Dishes ({stats.dishes??'…'})</button>
    <button type="button" role="tab" aria-selected={tab==='reports'} onClick={()=>setTab('reports')}>Reported reviews ({reports.length})</button>
    <button type="button" role="tab" aria-selected={tab==='users'} onClick={()=>setTab('users')}>Users</button>
  </div>
  {tab==='restaurants'&&<section className="mm-card"><h2>Restaurant approval</h2><p className="mm-muted">Only approved restaurants can appear in the public MongoDB catalogue.</p>
   <div className="mm-table-scroll"><table className="mm-table"><thead><tr><th>Restaurant</th><th>Owner</th><th>Status</th><th>Action</th></tr></thead><tbody>
   {restaurants.map(r=><tr key={r._id}><td><b>{r.name}</b><small>{r.location}</small><small>{r.description}</small></td><td>{r.owner?.name||'Unassigned'}<small>{r.owner?.email||''}</small></td>
     <td><span className={`mm-pill ${r.isApproved?'green':'amber'}`}>{r.isApproved?'Approved':'Pending'}</span></td><td><button className="mm-button small" type="button" disabled={busy} onClick={()=>approve(r,!r.isApproved)}>{r.isApproved?'Unapprove':'Approve'}</button></td></tr>)}
   </tbody></table></div>{restaurants.length===0&&<p>No restaurant registrations yet.</p>}
  </section>}
  {tab==='dishes'&&<AdminDishes onChanged={()=>load(query).catch(e=>setError(messageOf(e)))} notify={m=>{setStatus(m);setError('');}} fail={e=>{setError(messageOf(e));setStatus('');}}/>}
  {tab==='reports'&&<section className="mm-card"><h2>Reported reviews</h2><p className="mm-muted">Dismiss a false report or remove the offending review. Removal updates the dish rating.</p>
   {reports.length===0?<p>No reported reviews.</p>:reports.map(r=><article className="mm-report" key={r._id}><div><strong>{r.dish?.name||'Removed dish'}</strong> · {r.rating}/5 stars<p>{r.comment}</p><small>Reported for: {r.reportReason||'No reason provided'}</small><small>Posted by {r.user?.name||'Unknown'}</small></div><div className="mm-actions"><button type="button" className="mm-ghost" disabled={busy} onClick={()=>dismiss(r)}>Dismiss report</button><button type="button" className="mm-danger" disabled={busy} onClick={()=>removeReview(r)}>Remove review</button></div></article>)}
  </section>}
  {tab==='users'&&<section className="mm-card"><h2>Account moderation</h2><form className="mm-search-form" onSubmit={search}><input aria-label="Search users" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search name or email"/><button className="mm-button" disabled={busy}>Search</button></form>
   <div className="mm-table-scroll"><table className="mm-table"><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Action</th></tr></thead><tbody>
    {users.map(u=><tr key={u._id}><td>{u.name}</td><td>{u.email}</td><td>{u.role}</td><td>{u.isBanned?'Suspended':'Active'}</td><td><button className="mm-ghost" type="button" disabled={busy||u.role==='admin'||u._id===account._id} onClick={()=>setBan(u,!u.isBanned)}>{u.isBanned?'Restore':'Suspend'}</button></td></tr>)}
   </tbody></table></div>{users.length===0&&<p>No users found.</p>}
  </section>}
 </ModuleLayout>;
}
export default function AdminDashboard(){return <RoleGate role={['admin']}>{account=><Dashboard account={account}/>}</RoleGate>}
