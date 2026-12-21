import {useCallback,useEffect,useState} from 'react';
import {api,currency,fromPhotos,fromTags,toPhotos,toTags} from '../../components/management/api';

const CATEGORIES=['Breakfast','Starters','Starters & salads','Salads','Main courses','Burgers','Pizza','Pasta','Sides','Desserts','Drinks'];
const SPICE=['mild','medium','spicy','extra-spicy'];

// Admin "Dishes" tab: every dish, grouped by restaurant, each with Edit and Delete.
export default function AdminDishes({onChanged,notify,fail}){
 const [groups,setGroups]=useState([]),[search,setSearch]=useState(''),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false);
 const [editingId,setEditingId]=useState(''),[form,setForm]=useState(null);

 const load=useCallback(async(q='')=>{
  const {data}=await api.get('/admin/dishes',{params:{search:q}});
  setGroups(data.restaurants);setLoading(false);
 },[]);
 useEffect(()=>{
  const timer=setTimeout(()=>{load(search.trim()).catch(e=>{fail(e);setLoading(false)});},search?250:0);
  return ()=>clearTimeout(timer);
 },[search,load,fail]);

 const update=(k,v)=>setForm(f=>({...f,[k]:v}));
 function startEdit(d){
  setEditingId(d._id);
  setForm({name:d.name,description:d.description||'',price:String(d.price),cuisine:d.cuisine||'',category:d.category||CATEGORIES[4],tags:fromTags(d.tags),spiceLevel:d.spiceLevel||'medium',photos:fromPhotos(d.photos),isAvailable:d.isAvailable!==false});
 }
 function cancel(){setEditingId('');setForm(null);}
 async function save(event){
  event.preventDefault();setBusy(true);
  try{
   const payload={...form,price:Number(form.price),tags:toTags(form.tags),photos:toPhotos(form.photos)};
   const {data}=await api.patch(`/owner/dishes/${editingId}`,payload);
   cancel();await load(search.trim());if(onChanged)onChanged();notify(data.message||'Dish updated.');
  }catch(e){fail(e)}finally{setBusy(false)}
 }
 async function toggle(d){
  setBusy(true);
  try{await api.patch(`/owner/dishes/${d._id}`,{isAvailable:!d.isAvailable});await load(search.trim());notify(d.isAvailable?'Dish hidden from the menu.':'Dish is visible again.');}
  catch(e){fail(e)}finally{setBusy(false)}
 }
 async function remove(d){
  const reviews=d.reviewCount?` and its ${d.reviewCount} review${d.reviewCount===1?'':'s'}`:'';
  if(!window.confirm(`Permanently delete "${d.name}"${reviews}? This cannot be undone.`))return;
  setBusy(true);
  try{await api.delete(`/owner/dishes/${d._id}`,{data:{confirmName:d.name}});if(editingId===d._id)cancel();await load(search.trim());if(onChanged)onChanged();notify('Dish deleted.');}
  catch(e){fail(e)}finally{setBusy(false)}
 }

 const total=groups.reduce((n,g)=>n+g.dishes.length,0);
 return <section className="mm-card">
  <div className="mm-card-heading"><h2>Dishes</h2><span>{total} dish{total===1?'':'es'} in {groups.length} restaurant{groups.length===1?'':'s'}</span></div>
  <div className="mm-search-form"><input type="search" aria-label="Search dishes by name" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search any dish by name"/></div>
  {loading&&<p className="mm-muted">Loading dishes…</p>}
  {!loading&&groups.length===0&&<p>{search?'No dish matches that name.':'No restaurants yet.'}</p>}
  {groups.map(g=><div key={g._id} className="mm-group">
   <div className="mm-group-heading"><h3>{g.name}</h3><span className="mm-group-line" aria-hidden="true"/><small>{g.location} · {g.dishes.length} dish{g.dishes.length===1?'':'es'}</small></div>
   {g.dishes.length===0&&<p className="mm-muted">No dishes yet.</p>}
   <div className="mm-dishes mm-dishes-open">{g.dishes.map(d=><div key={d._id}>
    <article className="mm-dish-row">
     {d.photos?.[0]&&<img src={d.photos[0]} alt=""/>}
     <div><b>{d.name}</b><small>{d.category} · {currency(d.price)} · {d.isAvailable?'Available':'Hidden'} · {d.reviewCount||0} review{d.reviewCount===1?'':'s'}</small></div>
     <div className="mm-actions">
      <button className="mm-ghost" type="button" disabled={busy} onClick={()=>editingId===d._id?cancel():startEdit(d)}>{editingId===d._id?'Close':'Edit'}</button>
      <button className="mm-ghost" type="button" disabled={busy} onClick={()=>toggle(d)}>{d.isAvailable?'Hide':'Show'}</button>
      <button className="mm-danger" type="button" disabled={busy} onClick={()=>remove(d)}>Delete</button>
     </div>
    </article>
    {editingId===d._id&&form&&<form className="mm-form mm-inline-edit" onSubmit={save}>
     <div className="mm-form-grid"><label>Dish name *<input required value={form.name} onChange={e=>update('name',e.target.value)}/></label><label>Price (PKR) *<input required type="number" min="0" max="1000000" step="0.01" value={form.price} onChange={e=>update('price',e.target.value)}/></label></div>
     <div className="mm-form-grid"><label>Category *<select value={form.category} onChange={e=>update('category',e.target.value)}>{[...new Set([form.category,...CATEGORIES])].map(x=><option key={x}>{x}</option>)}</select></label><label>Cuisine *<input required value={form.cuisine} onChange={e=>update('cuisine',e.target.value)}/></label></div>
     <label>Description<textarea rows="3" value={form.description} onChange={e=>update('description',e.target.value)}/></label>
     <div className="mm-form-grid"><label>Tags (comma-separated)<input value={form.tags} onChange={e=>update('tags',e.target.value)}/></label><label>Spice level<select value={form.spiceLevel} onChange={e=>update('spiceLevel',e.target.value)}>{SPICE.map(x=><option key={x}>{x}</option>)}</select></label></div>
     <label>Photo URLs (one per line)<textarea rows="2" value={form.photos} onChange={e=>update('photos',e.target.value)}/></label>
     <label className="mm-inline"><input type="checkbox" checked={form.isAvailable} onChange={e=>update('isAvailable',e.target.checked)}/> Available on menu</label>
     <div className="mm-actions"><button className="mm-button" disabled={busy}>Save dish</button><button type="button" className="mm-ghost" onClick={cancel}>Cancel</button></div>
    </form>}
   </div>)}</div>
  </div>)}
 </section>;
}
