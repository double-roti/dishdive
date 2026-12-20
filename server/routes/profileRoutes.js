const express=require('express');
const User=require('../models/User');
const Review=require('../models/Review');
const {requireLogin}=require('../middleware/moduleAuth');
const {asText,strings,invalid,safeAsync}=require('../utils/moduleHelpers');
const router=express.Router();
router.use(requireLogin);
function publicUser(user){const u=user.toObject?user.toObject():{...user};delete u.password;delete u.__v;return u;}
router.get('/',(req,res)=>res.json({user:publicUser(req.account)}));
router.patch('/',safeAsync(async(req,res)=>{
  const {name,preferences}=req.body||{};
  const changes={};
  if(name!==undefined){changes.name=asText(name,100);if(!changes.name)return invalid(res,'Name cannot be blank.');}
  if(preferences!==undefined){
    if(!preferences||typeof preferences!=='object'||Array.isArray(preferences))return invalid(res,'Invalid preferences.');
    const p={...req.account.preferences?.toObject?.()||req.account.preferences||{}};
    if(Object.hasOwn(preferences,'dietary')){if(!Array.isArray(preferences.dietary))return invalid(res,'Dietary preferences must be a list.');p.dietary=strings(preferences.dietary);}
    if(Object.hasOwn(preferences,'favoriteCuisines')){if(!Array.isArray(preferences.favoriteCuisines))return invalid(res,'Cuisines must be a list.');p.favoriteCuisines=strings(preferences.favoriteCuisines);}
    if(Object.hasOwn(preferences,'spiceTolerance')){
      if(!['mild','medium','spicy','extra-spicy'].includes(preferences.spiceTolerance))return invalid(res,'Invalid spice tolerance.');
      p.spiceTolerance=preferences.spiceTolerance;
    }
    changes.preferences=p;
  }
  // No role, email, password or ban status can be changed through this route.
  const user=await User.findByIdAndUpdate(req.account._id,{$set:changes},{new:true,runValidators:true}).select('-password');
  res.json({user:publicUser(user),message:'Profile saved.'});
}));
router.get('/reviews',safeAsync(async(req,res)=>{
  const reviews=await Review.find({user:req.account._id}).sort({createdAt:-1}).limit(100)
    .populate({path:'dish',select:'name price restaurant',populate:{path:'restaurant',select:'name'}}).lean();
  res.json({reviews});
}));
module.exports=router;
