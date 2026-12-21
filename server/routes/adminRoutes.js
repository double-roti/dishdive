const express=require('express');
const Restaurant=require('../models/Restaurant');
const User=require('../models/User');
const Review=require('../models/Review');
const Dish=require('../models/Dish');
const {requireLogin,allowRoles}=require('../middleware/moduleAuth');
const {isId,asText,invalid,safeAsync,refreshRating}=require('../utils/moduleHelpers');
const router=express.Router();
router.use(requireLogin,allowRoles('admin'));
router.get('/overview',safeAsync(async(req,res)=>{
  const [pending,reported,users,restaurants,dishes]=await Promise.all([
    Restaurant.countDocuments({isApproved:false}),Review.countDocuments({isReported:true}),
    User.countDocuments(),Restaurant.countDocuments(),Dish.countDocuments()
  ]);
  res.json({stats:{pending,reported,users,restaurants,dishes}});
}));
router.get('/restaurants',safeAsync(async(req,res)=>{
  const where=req.query.status==='pending'?{isApproved:false}:req.query.status==='approved'?{isApproved:true}:{};
  const restaurants=await Restaurant.find(where).populate('owner','name email role').sort({createdAt:-1}).limit(300).lean();
  res.json({restaurants});
}));
router.patch('/restaurants/:id/approval',safeAsync(async(req,res)=>{
  if(!isId(req.params.id))return invalid(res,'Invalid restaurant ID.');
  if(typeof req.body?.isApproved!=='boolean')return invalid(res,'isApproved must be true or false.');
  const restaurant=await Restaurant.findByIdAndUpdate(req.params.id,{$set:{isApproved:req.body.isApproved}},{new:true});
  if(!restaurant)return res.status(404).json({message:'Restaurant not found.'});
  res.json({restaurant,message:restaurant.isApproved?'Restaurant approved.':'Restaurant hidden from public catalogue.'});
}));
// Every dish grouped by restaurant, for the admin "Dishes" tab. Editing and deleting reuse /api/owner/dishes/:id (admins may touch any dish).
router.get('/dishes',safeAsync(async(req,res)=>{
  const search=asText(req.query.search,80);
  const dishWhere=search?{name:{$regex:search.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),$options:'i'}}:{};
  const [restaurants,dishes]=await Promise.all([
    Restaurant.find().select('name location isApproved').sort({name:1}).lean(),
    Dish.find(dishWhere).sort({name:1}).limit(1500).lean()
  ]);
  const byRestaurant=new Map(restaurants.map(r=>[String(r._id),{...r,dishes:[]}]));
  for(const d of dishes){const g=byRestaurant.get(String(d.restaurant));if(g)g.dishes.push(d);}
  const groups=[...byRestaurant.values()].filter(g=>!search||g.dishes.length>0);
  res.json({restaurants:groups});
}));
router.get('/reports',safeAsync(async(req,res)=>{
  const reviews=await Review.find({isReported:true}).sort({updatedAt:-1}).limit(200)
    .populate('user','name email isBanned').populate({path:'dish',select:'name restaurant',populate:{path:'restaurant',select:'name'}}).lean();
  res.json({reviews});
}));
router.patch('/reviews/:id/dismiss',safeAsync(async(req,res)=>{
  if(!isId(req.params.id))return invalid(res,'Invalid review ID.');
  const review=await Review.findByIdAndUpdate(req.params.id,{$set:{isReported:false,reportReason:''}},{new:true});
  if(!review)return res.status(404).json({message:'Review not found.'});
  res.json({review,message:'Report dismissed.'});
}));
router.delete('/reviews/:id',safeAsync(async(req,res)=>{
  if(!isId(req.params.id))return invalid(res,'Invalid review ID.');
  const review=await Review.findById(req.params.id);
  if(!review)return res.status(404).json({message:'Review not found.'});
  if(req.body?.confirmation!=='DELETE')return invalid(res,'Type DELETE to confirm removal.');
  const dishId=String(review.dish);
  await review.deleteOne();
  await refreshRating(dishId);
  res.json({message:'Review removed and dish rating recalculated.'});
}));
router.get('/users',safeAsync(async(req,res)=>{
  const search=asText(req.query.search,80);
  const query=search?{$or:[{name:{$regex:search.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),$options:'i'}},{email:{$regex:search.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),$options:'i'}}]}:{};
  const users=await User.find(query).select('name email role isBanned createdAt').sort({createdAt:-1}).limit(150).lean();
  res.json({users});
}));
router.patch('/users/:id/ban',safeAsync(async(req,res)=>{
  if(!isId(req.params.id))return invalid(res,'Invalid user ID.');
  if(typeof req.body?.isBanned!=='boolean')return invalid(res,'isBanned must be true or false.');
  if(String(req.account._id)===req.params.id&&req.body.isBanned)return res.status(403).json({message:'You cannot ban yourself.'});
  const target=await User.findById(req.params.id);
  if(!target)return res.status(404).json({message:'User not found.'});
  if(target.role==='admin'&&req.body.isBanned)return res.status(403).json({message:'Administrator accounts cannot be banned through this panel.'});
  target.isBanned=req.body.isBanned;await target.save();
  res.json({user:{_id:target._id,name:target.name,email:target.email,role:target.role,isBanned:target.isBanned},message:target.isBanned?'User suspended.':'User restored.'});
}));
module.exports=router;
