/*
 * DISHDIVE restaurant and dish importer.
 * Run from the repository's server directory:
 *   node scripts/importCatalogue.cjs                 # DRY RUN; no changes
 *   node scripts/importCatalogue.cjs --apply --owner-email=OWNER_EMAIL
 * 
 * The importer ONLY inserts missing restaurants and dishes, never drops collections
 * or deletes records. Existing five demo dishes remain until the team backs up and
 * intentionally removes them. Re-running won't duplicate imported dishes.
 */
const dns = require('dns');
dns.setServers(['8.8.8.8', '1.1.1.1']);
const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const Restaurant = require('../models/Restaurant');
const Dish = require('../models/Dish');
const User = require('../models/User');
const data = require(path.join(__dirname, '..', 'data', 'DISHDIVE_Catalogue_Data.json'));

const apply = process.argv.includes('--apply');
const ownerFlag = process.argv.find(x => x.startsWith('--owner-email='));
const ownerEmail = ownerFlag ? ownerFlag.slice('--owner-email='.length).trim().toLowerCase() : '';
const normalize = text => String(text || '').trim().toLocaleLowerCase('en');
const escapeRegex = text => String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

async function main() {
  if (data.restaurants.length !== 9 || data.dishes.length !== 159) throw new Error('Unexpected dataset size.');
  if (!process.env.MONGO_URI) throw new Error('Missing MONGO_URI in server/.env');
  console.log(`DISHDIVE catalogue: ${data.restaurants.length} restaurants, ${data.dishes.length} dishes`);
  console.log(`MODE: ${apply ? 'APPLY (WRITE)' : 'DRY RUN (READ ONLY)'}`);
  await mongoose.connect(process.env.MONGO_URI);
  const [restaurantsBefore, dishesBefore] = await Promise.all([Restaurant.find().lean(), Dish.find().lean()]);
  const names = new Map(restaurantsBefore.map(r => [normalize(r.name), r]));
  const oldDishes = new Map();
  for (const d of dishesBefore) oldDishes.set(`${String(d.restaurant)}::${normalize(d.name)}`, d);
  let newRestaurants = 0, newDishes = 0, alreadyExisting = 0;
  for (const r of data.restaurants) {
    const old = names.get(normalize(r.name));
    if (!old) newRestaurants++;
    for (const d of data.dishes.filter(x => x.restaurantRef === r.refId)) {
      if (old && oldDishes.has(`${String(old._id)}::${normalize(d.name)}`)) alreadyExisting++;
      else newDishes++;
    }
  }
  console.log(`Current database: ${restaurantsBefore.length} restaurants, ${dishesBefore.length} dishes.`);
  console.log(`Planned additions (estimate): ${newRestaurants} restaurants and ${newDishes} dishes; ${alreadyExisting} matching dishes already there.`);
  console.log('Two dishes have no published price. They will use price=0 with the tag price-not-listed until the owner supplies a real price.');
  if (!apply) {console.log('NO CHANGES MADE.'); return;}
  if (!ownerEmail) throw new Error('Supply --owner-email=... for an EXISTING approved owner/admin user.');
  const owner = await User.findOne({email: ownerEmail});
  if (!owner || !['owner','admin'].includes(owner.role)) throw new Error('Owner email must belong to an existing user with role owner or admin.');
  const links = mongoose.connection.collection('catalogue_import_links');
  await links.createIndex({refId:1},{unique:true});
  let rAdded=0,dAdded=0,dLinked=0;
  for (const rData of data.restaurants) {
    let r = await Restaurant.findOne({name: new RegExp(`^${escapeRegex(rData.name)}$`, 'i')});
    if (!r) {
      r = await Restaurant.create({owner: owner._id, name:rData.name, description:rData.description,
        location:rData.location, address:rData.address, logoUrl:rData.logoUrl, isApproved:true});
      rAdded++;
    }
    await links.updateOne({refId: `restaurant:${rData.refId}`},
      {$set:{kind:'restaurant',refId:`restaurant:${rData.refId}`,documentId:r._id}}, {upsert:true});
    for (const dData of data.dishes.filter(x=>x.restaurantRef===rData.refId)) {
      const link = await links.findOne({refId:dData.refId});
      let dish = link && link.documentId ? await Dish.findById(link.documentId):null;
      if (!dish) dish = await Dish.findOne({restaurant:r._id,name:new RegExp(`^${escapeRegex(dData.name)}$`,'i')});
      if (!dish) {
        const tags = [...new Set([...(dData.tags||[]),...(dData.price == null ? ['price-not-listed']:[])])];
        dish = await Dish.create({restaurant:r._id,name:dData.name,description:dData.description,
          price:dData.price == null ? 0 : dData.price,cuisine:dData.cuisine,category:dData.category,
          tags,spiceLevel:dData.spiceLevel,photos:dData.photos,isAvailable:true});
        dAdded++;
      } else {dLinked++;}
      await links.updateOne({refId:dData.refId},{$set:{kind:'dish',refId:dData.refId,
        documentId:dish._id,priceUnlisted:dData.price==null}},{upsert:true});
    }
  }
  console.log(`DONE: added ${rAdded} restaurants, ${dAdded} dishes; linked ${dLinked} existing dishes. Nothing deleted.`);
  console.log('The original five sample dishes remain. the team can review and remove those separately after taking a database backup.');
}
main().catch(e => { console.error('IMPORT FAILED:',e.message);process.exitCode=1; })
  .finally(async () => { await mongoose.disconnect(); });
