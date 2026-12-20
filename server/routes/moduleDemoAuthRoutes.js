// DEVELOPMENT TESTING ONLY. Ayaan's regular authentication is the real login flow.
const express=require('express');
const bcrypt=require('bcryptjs');
const jwt=require('jsonwebtoken');
const User=require('../models/User');
const router=express.Router();
router.post('/login',async(req,res,next)=>{
 try{
  if(process.env.NODE_ENV==='production'||process.env.MALAIKA_DEMO_MODE!=='true')return res.status(404).json({message:'Demo login disabled.'});
  const email=typeof req.body?.email==='string'?req.body.email.toLowerCase().trim():'';
  const password=typeof req.body?.password==='string'?req.body.password:'';
  if(!email||!password)return res.status(400).json({message:'Enter email and password.'});
  if(!process.env.JWT_SECRET)return res.status(503).json({message:'JWT_SECRET is missing.'});
  const user=await User.findOne({email});
  if(!user||user.isBanned||!['owner','admin'].includes(user.role)||!(await bcrypt.compare(password,user.password)))
    return res.status(401).json({message:'Invalid login details.'});
  const token=jwt.sign({userId:String(user._id)},process.env.JWT_SECRET,{algorithm:'HS256',expiresIn:'8h'});
  res.json({token,user:{id:user._id,name:user.name,role:user.role,email:user.email}});
 }catch(e){next(e)}
});
module.exports=router;
