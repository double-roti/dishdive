import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {api, messageOf} from './api';
import ModuleLayout from './ModuleLayout';

export default function RoleGate({role,children}) {
 const [account,setAccount]=useState(null);
 const [state,setState]=useState('loading');
 const [message,setMessage]=useState('');
 useEffect(()=>{
  let active=true;
  api.get('/profile').then(({data})=>{if(active){setAccount(data.user);setState('ready');}})
    .catch(e=>{if(active){setMessage(messageOf(e));setState('error');}});
  return ()=>{active=false;};
 },[]);
 if(state==='loading')return <ModuleLayout title="Checking your access"><p>Loading profile...</p></ModuleLayout>;
 if(state==='error')return <ModuleLayout title="Login required" banner={message}>
   <div className="mm-card"><p>Sign in with your registered DISHDIVE account. For local development, the optional demo login is available.</p><Link className="mm-button" to="/module-login">Open module demo login</Link></div>
 </ModuleLayout>;
 if(role && !role.includes(account?.role))return <ModuleLayout title="Access restricted"><p>Your account role is <b>{account?.role}</b>. This page needs {role.join(' or ')} access.</p></ModuleLayout>;
 return children(account);
}
