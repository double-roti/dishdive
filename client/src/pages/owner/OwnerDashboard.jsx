import {useCallback,useEffect,useState} from 'react';
import ModuleLayout from '../../components/management/ModuleLayout';
import RoleGate from '../../components/management/RoleGate';
import {api,currency,fromPhotos,fromTags,messageOf,toPhotos,toTags} from '../../components/management/api';

const emptyRestaurant={name:'',location:'',address:'',description:'',logoUrl:''};
const emptyDish={name:'',description:'',price:'',cuisine:'',category:'Main courses',tags:'',spiceLevel:'medium',photos:'',isAvailable:true};

function Dashboard({account}) {
 const isAdmin=account.role==='admin'; // admins can manage every restaurant and dish
 const [dishQuery,setDishQuery]=useState(''),[dishMatches,setDishMatches]=useState([]);
 const [restaurants,setRestaurants]=useState([]),[stats,setStats]=useState({});
 const [chosen,setChosen]=useState(''),[dishes,setDishes]=useState([]);
 const [restaurantForm,setRestaurantForm]=useState(emptyRestaurant),[restaurantEditing,setRestaurantEditing]=useState('');
 const [dishForm,setDishForm]=useState(emptyDish),[dishEditing,setDishEditing]=useState('');
 const [status,setStatus]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const [confirmRestaurant,setConfirmRestaurant]=useState(''),[confirmDish,setConfirmDish]=useState('');

 const load=useCallback(async()=>{
  const {data}=await api.get('/owner/overview');
  setRestaurants(data.restaurants);setStats(data.stats);
  setChosen(prev=>data.restaurants.some(r=>r._id===prev)?prev:(data.restaurants[0]?._id||''));
 },[]);
 const loadDishes=useCallback(async(id)=>{
  if(!id){setDishes([]);return;}
  const {data}=await api.get(`/owner/restaurants/${id}/dishes`);setDishes(data.dishes);
 },[]);
 useEffect(()=>{load().catch(e=>setError(messageOf(e)));},[load]);
 useEffect(()=>{loadDishes(chosen).catch(e=>setError(messageOf(e)));},[chosen,loadDishes]);
 useEffect(()=>{
  const q=dishQuery.trim();
  if(!isAdmin||q.length<2){setDishMatches([]);return;}
  const timer=setTimeout(()=>{api.get('/owner/dishes/search',{params:{q}}).then(r=>setDishMatches(r.data.dishes)).catch(e=>setError(messageOf(e)));},250);
  return ()=>clearTimeout(timer);
 },[dishQuery,isAdmin]);
 const current=restaurants.find(x=>x._id===chosen);
 const updateRestaurant=(k,v)=>setRestaurantForm(x=>({...x,[k]:v}));
 const updateDish=(k,v)=>setDishForm(x=>({...x,[k]:v}));
 const notify=(msg)=>{setStatus(msg);setError('');};
 const fail=e=>{setError(messageOf(e));setStatus('');};
 async function saveRestaurant(event){
  event.preventDefault();setBusy(true);
  try{
   const {data}=restaurantEditing?
     await api.patch(`/owner/restaurants/${restaurantEditing}`,restaurantForm):
     await api.post('/owner/restaurants',restaurantForm);
   await load();setChosen(data.restaurant._id);setRestaurantForm(emptyRestaurant);setRestaurantEditing('');notify(data.message);
  }catch(e){fail(e)}finally{setBusy(false)}
 }
 function editRestaurant(r){setRestaurantEditing(r._id);setRestaurantForm({name:r.name,location:r.location,address:r.address||'',description:r.description||'',logoUrl:r.logoUrl||''});window.scrollTo({top:0,behavior:'smooth'});}
 async function deleteRestaurant(){
  if(!current)return;
  setBusy(true);try{await api.delete(`/owner/restaurants/${chosen}`,{data:{confirmName:confirmRestaurant}});setChosen('');setConfirmRestaurant('');await load();notify('Restaurant deleted.');}
  catch(e){fail(e)}finally{setBusy(false)}
 }
 function editDish(d){setDishEditing(d._id);setDishForm({name:d.name,description:d.description||'',price:String(d.price),cuisine:d.cuisine||'',category:d.category||'',tags:fromTags(d.tags),spiceLevel:d.spiceLevel||'medium',photos:fromPhotos(d.photos),isAvailable:d.isAvailable!==false});setConfirmDish('');}
 function pickFoundDish(d){setChosen(d.restaurant?._id||'');editDish(d);setDishQuery('');setDishMatches([]);window.scrollTo({top:0,behavior:'smooth'});}
 function resetDish(){setDishEditing('');setDishForm(emptyDish);setConfirmDish('');}
 async function saveDish(event){
  event.preventDefault();if(!chosen)return;
  setBusy(true);
  try{
   const payload={...dishForm,price:Number(dishForm.price),tags:toTags(dishForm.tags),photos:toPhotos(dishForm.photos)};
   const {data}=dishEditing?await api.patch(`/owner/dishes/${dishEditing}`,payload):await api.post(`/owner/restaurants/${chosen}/dishes`,payload);
   await loadDishes(chosen);await load();resetDish();notify(data.message);
  }catch(e){fail(e)}finally{setBusy(false)}
 }
 async function setAvailability(d){
  setBusy(true);try{await api.patch(`/owner/dishes/${d._id}`,{isAvailable:!d.isAvailable});await loadDishes(chosen);await load();notify('Dish availability updated.');}
  catch(e){fail(e)}finally{setBusy(false)}
 }
 async function deleteDish(){
  setBusy(true);try{await api.delete(`/owner/dishes/${dishEditing}`,{data:{confirmName:confirmDish}});await loadDishes(chosen);await load();resetDish();notify('Dish deleted.');}
  catch(e){fail(e)}finally{setBusy(false)}
 }
 async function uploadImage(event,forRestaurant){
  const file=event.target.files?.[0];if(!file)return;
  setBusy(true);try{const form=new FormData();form.append('photo',file);const {data}=await api.post('/owner/upload',form);
   if(forRestaurant)updateRestaurant('logoUrl',data.url);
   else updateDish('photos',[...toPhotos(dishForm.photos),data.url].join('\n'));
   notify(`Image uploaded (${data.storage}). Save the form to attach it.`);
  }catch(e){fail(e)}finally{setBusy(false);event.target.value=''}
 }
 return <ModuleLayout title="Restaurant management" description={isAdmin?`Welcome, ${account.name}. As an admin you can manage every restaurant and dish.`:`Welcome, ${account.name}. Manage your restaurant details, dishes, menus and photos.`}>
   {status&&<div className="mm-success" role="status">{status}</div>}{error&&<div className="mm-error" role="alert">{error}</div>}
   <div className="mm-stats"><div><b>{stats.restaurants??0}</b><span>{isAdmin?'All restaurants':'My restaurants'}</span></div><div><b>{stats.dishes??0}</b><span>Menu dishes</span></div><div><b>{stats.available??0}</b><span>Available dishes</span></div><div><b>{stats.reviews??0}</b><span>Customer reviews</span></div></div>
   <section className="mm-columns">
     <div className="mm-card"><div className="mm-card-heading"><h2>{isAdmin?'All restaurants':'My restaurants'}</h2><span>{restaurants.length} registered</span></div>
       {restaurants.length===0&&<p className="mm-muted">No restaurants yet. Create one below.</p>}
       <div className="mm-list">{restaurants.map(r=><button type="button" key={r._id} onClick={()=>{setChosen(r._id);resetDish()}} className={`mm-list-item ${chosen===r._id?'active':''}`}>
         <b>{r.name}</b><small>{r.location} · {r.isApproved?'Approved':'Pending approval'}{isAdmin&&r.owner?.name?` · Owner: ${r.owner.name}`:''}</small></button>)}</div>
       <hr/><h3>{restaurantEditing?'Edit restaurant':'Add a restaurant'}</h3>
       <form onSubmit={saveRestaurant} className="mm-form">
         <label>Name *<input value={restaurantForm.name} required maxLength="100" onChange={e=>updateRestaurant('name',e.target.value)}/></label>
         <label>Area / Location *<input value={restaurantForm.location} required maxLength="100" placeholder="F-7, Islamabad" onChange={e=>updateRestaurant('location',e.target.value)}/></label>
         <label>Full address<input value={restaurantForm.address} onChange={e=>updateRestaurant('address',e.target.value)}/></label>
         <label>Restaurant description<textarea rows="3" value={restaurantForm.description} onChange={e=>updateRestaurant('description',e.target.value)}/></label>
         <label>Logo URL<input value={restaurantForm.logoUrl} onChange={e=>updateRestaurant('logoUrl',e.target.value)}/></label>
         <label>Or upload a logo<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>uploadImage(e,true)}/></label>
         {restaurantForm.logoUrl&&<img className="mm-preview small" src={restaurantForm.logoUrl} alt="Logo preview"/>}
         <div className="mm-actions"><button className="mm-button" disabled={busy}>{restaurantEditing?'Save changes':'Create restaurant'}</button>{restaurantEditing&&<button className="mm-ghost" type="button" onClick={()=>{setRestaurantEditing('');setRestaurantForm(emptyRestaurant)}}>Cancel</button>}</div>
       </form>
       {current&&<div className="mm-danger-zone"><h4>Restaurant settings</h4><button type="button" className="mm-ghost" onClick={()=>editRestaurant(current)}>Edit selected restaurant</button><p className="mm-muted">Delete an empty restaurant only. Type its exact name to confirm.</p><input aria-label="Confirm restaurant name" placeholder={current.name} value={confirmRestaurant} onChange={e=>setConfirmRestaurant(e.target.value)}/><button type="button" className="mm-danger" disabled={busy||confirmRestaurant!==current.name} onClick={deleteRestaurant}>Delete restaurant</button></div>}
     </div>
     <div className="mm-card"><div className="mm-card-heading"><h2>Dish Menu</h2><span>{current?.name||'Select a restaurant'}</span></div>
       {isAdmin&&<div className="mm-form"><label>Find any dish by name<input type="search" value={dishQuery} placeholder="Type at least 2 letters, e.g. burger" onChange={e=>setDishQuery(e.target.value)}/></label>
         {dishQuery.trim().length>=2&&dishMatches.length===0&&<p className="mm-muted">No dish matches that name.</p>}
         {dishMatches.length>0&&<div className="mm-list">{dishMatches.map(d=><button type="button" key={d._id} className="mm-list-item" onClick={()=>pickFoundDish(d)}><b>{d.name}</b><small>{d.restaurant?.name||'Unknown restaurant'} · {currency(d.price)} · click to edit</small></button>)}</div>}
       </div>}
       {!current?<p className="mm-muted">Create or choose a restaurant to manage its menu.</p>:<>
         <p className="mm-muted">Menu: {dishes.length} dishes. New restaurants must be approved by an admin before they appear in public discovery.</p>
         <div className="mm-dishes">{dishes.map(d=><article key={d._id} className="mm-dish-row">
           {d.photos?.[0]&&<img src={d.photos[0]} alt=""/>}<div><b>{d.name}</b><small>{d.category} · {currency(d.price)} · {d.isAvailable?'Available':'Hidden'}</small></div>
           <div className="mm-actions"><button className="mm-ghost" type="button" onClick={()=>editDish(d)}>Edit</button><button className="mm-ghost" type="button" disabled={busy} onClick={()=>setAvailability(d)}>{d.isAvailable?'Hide':'Show'}</button></div>
         </article>)}</div>
         <hr/><h3>{dishEditing?'Edit dish':'Add new dish'}</h3>
         <form onSubmit={saveDish} className="mm-form">
           <div className="mm-form-grid"><label>Dish name *<input required value={dishForm.name} onChange={e=>updateDish('name',e.target.value)}/></label><label>Price (PKR) *<input required min="0" max="1000000" step="0.01" type="number" value={dishForm.price} onChange={e=>updateDish('price',e.target.value)}/></label></div>
           <div className="mm-form-grid"><label>Category *<select value={dishForm.category} onChange={e=>updateDish('category',e.target.value)}>{['Breakfast','Starters','Starters & salads','Salads','Main courses','Burgers','Pizza','Pasta','Sides','Desserts','Drinks'].map(x=><option key={x}>{x}</option>)}</select></label><label>Cuisine *<input required placeholder="Italian, Pakistani, Chinese..." value={dishForm.cuisine} onChange={e=>updateDish('cuisine',e.target.value)}/></label></div>
           <label>Description<textarea rows="3" value={dishForm.description} onChange={e=>updateDish('description',e.target.value)}/></label>
           <div className="mm-form-grid"><label>Tags (comma-separated)<input value={dishForm.tags} onChange={e=>updateDish('tags',e.target.value)} placeholder="cheesy, spicy, creamy"/></label><label>Spice level<select value={dishForm.spiceLevel} onChange={e=>updateDish('spiceLevel',e.target.value)}>{['mild','medium','spicy','extra-spicy'].map(x=><option key={x}>{x}</option>)}</select></label></div>
           <label>Photo URLs (one per line)<textarea rows="3" value={dishForm.photos} onChange={e=>updateDish('photos',e.target.value)}/></label>
           <label>Upload real food photo<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>uploadImage(e,false)}/></label>
           {toPhotos(dishForm.photos)[0]&&<img className="mm-preview" src={toPhotos(dishForm.photos)[0]} alt="Dish preview"/>}
           <label className="mm-inline"><input type="checkbox" checked={dishForm.isAvailable} onChange={e=>updateDish('isAvailable',e.target.checked)}/> Available on menu</label>
           <div className="mm-actions"><button className="mm-button" disabled={busy}>{dishEditing?'Save dish':'Add dish'}</button>{dishEditing&&<button type="button" className="mm-ghost" onClick={resetDish}>Cancel edit</button>}</div>
         </form>
         {dishEditing&&<div className="mm-danger-zone"><p>{isAdmin?'Admin: deleting removes the dish and all its reviews. Type the dish name exactly:':'Delete this dish only if it has no reviews. Type the dish name exactly:'}</p><input aria-label="Confirm dish name" placeholder={dishForm.name} value={confirmDish} onChange={e=>setConfirmDish(e.target.value)}/><button type="button" className="mm-danger" disabled={busy||confirmDish!==dishForm.name} onClick={deleteDish}>Delete dish</button></div>}
       </>}
     </div>
   </section>
 </ModuleLayout>;
}
export default function OwnerDashboard(){return <RoleGate role={['owner','admin']}>{account=><Dashboard account={account}/>}</RoleGate>}
