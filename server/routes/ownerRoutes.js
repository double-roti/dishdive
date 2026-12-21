const express = require('express');
const path = require('path');
const crypto = require('crypto');
const fs = require('fs/promises');
const multer = require('multer');
const Restaurant = require('../models/Restaurant');
const Dish = require('../models/Dish');
const Review = require('../models/Review');
const Collection = require('../models/Collection');
const { requireLogin, allowRoles } = require('../middleware/moduleAuth');
const { isId, asText, strings, url, invalid, safeAsync } = require('../utils/moduleHelpers');

const router = express.Router();
router.use(requireLogin, allowRoles('owner', 'admin'));
// Admins have full access to every restaurant and dish; owners only to their own.
const isAdmin = user => user.role === 'admin';
const own = async (id, user) => {
  if (!isId(id)) return null;
  const r = await Restaurant.findById(id);
  if (!r) return null;
  return isAdmin(user) || String(r.owner) === String(user._id) ? r : null;
};
const escapeRegex = text => String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const permittedDish = async (dishId, user) => {
  if (!isId(dishId)) return null;
  const d = await Dish.findById(dishId);
  if (!d) return null;
  return await own(String(d.restaurant), user) ? d : null;
};

const scope = user => isAdmin(user) ? {} : {owner:user._id};
router.get('/overview', safeAsync(async (req,res) => {
  const restaurants = await Restaurant.find(scope(req.account)).populate('owner','name email').sort({createdAt:-1}).lean();
  const ids = restaurants.map(r=>r._id);
  const [dishCount, availableCount, reviewsCount] = await Promise.all([
    Dish.countDocuments({restaurant:{$in:ids}}),
    Dish.countDocuments({restaurant:{$in:ids},isAvailable:true}),
    Dish.find({restaurant:{$in:ids}}).distinct('_id').then(ids=>Review.countDocuments({dish:{$in:ids}}))
  ]);
  res.json({ restaurants, stats:{restaurants:restaurants.length,dishes:dishCount,available:availableCount,reviews:reviewsCount} });
}));
router.get('/restaurants', safeAsync(async (req,res) => {
  res.json({restaurants:await Restaurant.find(scope(req.account)).populate('owner','name email').sort({createdAt:-1}).lean()});
}));
// Find dishes by name across the restaurants you may manage (admins: every restaurant).
router.get('/dishes/search', safeAsync(async (req,res) => {
  const q = asText(req.query.q,80);
  if (q.length < 2) return res.json({dishes:[]});
  const where = {name:{$regex:escapeRegex(q),$options:'i'}};
  if (!isAdmin(req.account)) where.restaurant = {$in: await Restaurant.find({owner:req.account._id}).distinct('_id')};
  const dishes = await Dish.find(where).populate('restaurant','name location').sort({name:1}).limit(30).lean();
  res.json({dishes});
}));
router.post('/restaurants', safeAsync(async (req,res) => {
  const name = asText(req.body?.name,100), location = asText(req.body?.location,100);
  if (!name || !location) return invalid(res,'Restaurant name and location are required.');
  const logo = url(req.body.logoUrl);
  if (logo === null) return invalid(res,'Logo must be a valid http(s) or uploaded image URL.');
  const admin = isAdmin(req.account);
  const restaurant = await Restaurant.create({owner:req.account._id, name, location,
    address:asText(req.body.address,200), description:asText(req.body.description,800), logoUrl:logo,
    isApproved:admin});
  res.status(201).json({restaurant,message:admin?'Restaurant created.':'Restaurant submitted for admin approval.'});
}));
router.patch('/restaurants/:id', safeAsync(async (req,res) => {
  const restaurant=await own(req.params.id,req.account);
  if(!restaurant) return res.status(404).json({message:isAdmin(req.account)?'Restaurant not found.':'Restaurant not found in your account.'});
  const updates={};
  for(const k of ['name','location','address','description']){
    if(Object.hasOwn(req.body||{},k)) updates[k]=asText(req.body[k],{name:100,location:100,address:200,description:800}[k]);
  }
  if (updates.name === '' || updates.location === '') return invalid(res,'Name and location cannot be blank.');
  if(Object.hasOwn(req.body||{},'logoUrl')){
    updates.logoUrl=url(req.body.logoUrl);
    if(updates.logoUrl===null) return invalid(res,'Invalid logo URL.');
  }
  // Re-review substantive restaurant identity changes.
  if(!isAdmin(req.account) && (updates.name !== undefined || updates.location !== undefined || updates.address !== undefined)){
    updates.isApproved=false;
  }
  Object.assign(restaurant,updates);
  await restaurant.save();
  res.json({restaurant, message:restaurant.isApproved?'Restaurant updated.':'Updated; awaiting admin approval.'});
}));
router.delete('/restaurants/:id', safeAsync(async (req,res) => {
  const restaurant=await own(req.params.id,req.account);
  if(!restaurant) return res.status(404).json({message:'Restaurant not found in your account.'});
  if(req.body?.confirmName!==restaurant.name) return invalid(res,'Type the restaurant name to confirm deletion.');
  if(await Dish.exists({restaurant:restaurant._id})) return res.status(409).json({message:'Delete your menu dishes first before deleting the restaurant.'});
  await restaurant.deleteOne();
  res.json({message:'Empty restaurant deleted.'});
}));

router.get('/restaurants/:id/dishes', safeAsync(async (req,res) => {
  const restaurant=await own(req.params.id,req.account);
  if(!restaurant) return res.status(404).json({message:'Restaurant not found in your account.'});
  res.json({restaurant,dishes:await Dish.find({restaurant:restaurant._id}).sort({createdAt:-1}).lean()});
}));
function dishChanges(body,create) {
  const changes={};
  for(const k of ['name','description','cuisine','category']) {
    if(Object.hasOwn(body,k)) changes[k]=asText(body[k],k==='description'?850:120);
  }
  if(create){
    for(const k of ['name','cuisine','category']) if(!changes[k]) throw new Error(`${k} is required.`);
  }
  for(const k of ['name','cuisine','category'])if(Object.hasOwn(changes,k) && !changes[k])throw new Error(`${k} cannot be empty.`);
  if(Object.hasOwn(body,'price')) {
    const price=Number(body.price);
    if(!Number.isFinite(price)||price<0||price>1000000 || body.price==='' || body.price===null) throw new Error('Enter a valid non-negative price.');
    changes.price=Math.round(price*100)/100;
  } else if(create) throw new Error('Price is required.');
  if(Object.hasOwn(body,'tags')){
    if(!Array.isArray(body.tags)) throw new Error('Tags must be an array.');
    changes.tags=strings(body.tags);
  }
  if(Object.hasOwn(body,'spiceLevel')) {
    if(!['mild','medium','spicy','extra-spicy'].includes(body.spiceLevel))throw new Error('Invalid spice level.');
    changes.spiceLevel=body.spiceLevel;
  }
  if(Object.hasOwn(body,'isAvailable')){
    if(typeof body.isAvailable!=='boolean') throw new Error('Availability must be true or false.');
    changes.isAvailable=body.isAvailable;
  }
  if(Object.hasOwn(body,'photos')){
    if(!Array.isArray(body.photos))throw new Error('Photos must be a list.');
    if(body.photos.length>8)throw new Error('Maximum 8 photos per dish.');
    changes.photos=body.photos.map(url);
    if(changes.photos.includes(null))throw new Error('Invalid image URL.');
    changes.photos=changes.photos.filter(Boolean);
  }
  return changes;
}
router.post('/restaurants/:id/dishes', safeAsync(async(req,res)=>{
  const restaurant=await own(req.params.id,req.account);
  if(!restaurant)return res.status(404).json({message:'Restaurant not found in your account.'});
  let changes; try{changes=dishChanges(req.body||{},true)}catch(e){return invalid(res,e.message)}
  const dish=await Dish.create({restaurant:restaurant._id,...changes});
  res.status(201).json({dish,message:'Dish created.'});
}));
router.patch('/dishes/:id', safeAsync(async(req,res)=>{
  const dish=await permittedDish(req.params.id,req.account);
  if(!dish)return res.status(404).json({message:'Dish not found in your restaurants.'});
  let changes;try{changes=dishChanges(req.body||{},false)}catch(e){return invalid(res,e.message)}
  Object.assign(dish,changes);
  await dish.save();
  res.json({dish,message:'Dish updated.'});
}));
router.delete('/dishes/:id', safeAsync(async(req,res)=>{
  const dish=await permittedDish(req.params.id,req.account);
  if(!dish)return res.status(404).json({message:'Dish not found in your restaurants.'});
  if(req.body?.confirmName!==dish.name)return invalid(res,'Type the dish name to confirm deletion.');
  if(await Review.exists({dish:dish._id})){
    // Owners keep customer reviews (they hide the dish instead); admins may remove a dish together with its reviews.
    if(!isAdmin(req.account))return res.status(409).json({message:'Dish has reviews. Mark unavailable instead to preserve customer reviews.'});
    await Review.deleteMany({dish:dish._id});
  }
  await Collection.updateMany({dishes:dish._id},{$pull:{dishes:dish._id}});
  await dish.deleteOne();
  // If this was an imported reference item, remove the old mapping so it cannot point to a deleted document.
  await Dish.db.collection('catalogue_import_links').deleteMany({kind:'dish', documentId:dish._id});
  res.json({message:'Dish deleted.'});
}));

const upload=multer({storage:multer.memoryStorage(),limits:{fileSize:4*1024*1024},
  fileFilter:(req,file,cb)=>cb(null,['image/png','image/jpeg','image/webp'].includes(file.mimetype))});
router.post('/upload',upload.single('photo'),safeAsync(async(req,res)=>{
  if(!req.file)return invalid(res,'Upload a PNG, JPG, or WebP image up to 4MB.');
  const b=req.file.buffer;
  let ext='';
  if(b.length>3&&b[0]===0xff&&b[1]===0xd8&&b[2]===0xff)ext='jpg';
  if(b.length>7&&b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))ext='png';
  if(b.length>12&&b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP')ext='webp';
  if(!ext)return invalid(res,'Invalid image file contents.');
  if(process.env.CLOUDINARY_CLOUD_NAME&&process.env.CLOUDINARY_API_KEY&&process.env.CLOUDINARY_API_SECRET){
    const cloudinary=require('cloudinary').v2;
    cloudinary.config({cloud_name:process.env.CLOUDINARY_CLOUD_NAME,api_key:process.env.CLOUDINARY_API_KEY,api_secret:process.env.CLOUDINARY_API_SECRET});
    const result=await new Promise((resolve,reject)=>{
      const stream=cloudinary.uploader.upload_stream({folder:'dishdive/menu',resource_type:'image'},(err,data)=>err?reject(err):resolve(data));
      stream.end(b);
    });
    return res.status(201).json({url:result.secure_url,storage:'cloudinary'});
  }
  if(process.env.NODE_ENV==='production')return res.status(503).json({message:'Configure Cloudinary for production image uploads.'});
  const dir=path.join(__dirname,'../uploads');await fs.mkdir(dir,{recursive:true});
  const name=`${crypto.randomUUID()}.${ext}`;
  await fs.writeFile(path.join(dir,name),b,{flag:'wx'});
  const base=(process.env.PUBLIC_SERVER_URL||`http://localhost:${process.env.PORT||5000}`).replace(/\/$/,'');
  res.status(201).json({url:`${base}/uploads/${name}`,storage:'local-dev'});
}));
module.exports=router;
