// Vidit Garg | A2 | Synthetic bakery production log
(() => {
const bakery=db.getSiblingDB("VG_Bakery_A2")
const show=(label,value)=>print(label+"\n"+JSON.stringify(value,null,2))
const names=["Milk bread","Masala bun","Brownie","Croissant"]
const costs=[24,12,30,42]
const raw=[]
let seed=71
function draw(n){
  seed=seed*16807%2147483647
  return seed%n
}
for(let d=1;d<=90;d++){
  const day=new Date(Date.UTC(2026,6,d))
  const weekend=[0,6].includes(day.getUTCDay())
  for(let k=0;k<4;k++){
    const made=[70,60,45,35][k]+draw(7)-3
    const demand=[65,59,35,31][k]+draw(21)-10+(weekend?[1,12,6,4][k]:0)
    const sold=Math.min(made,demand)
    raw.push({_id:day.toISOString().slice(0,10)+"_"+k,day,product:names[k],
      made,sold,waste:made-sold,cost:costs[k]})
  }
}
function check(rows){
  const keys=new Set(), ids=new Set()
  const errors={duplicate:0,missing:0,date:0,categoryOrCost:0,type:0,range:0,balance:0,badKey:0}
  for(const r of rows){
    if(["_id","day","product","made","sold","waste","cost"].some(k=>r[k]==null)) errors.missing++
    if(!(r.day instanceof Date && r.day>=new Date("2026-07-01")&&r.day<new Date("2026-09-29"))){errors.date++;continue}
    const k=names.indexOf(r.product), key=r.day.toISOString().slice(0,10)+"_"+k
    if(keys.has(key)||ids.has(r._id)) errors.duplicate++
    keys.add(key); ids.add(r._id)
    if(r._id!==key) errors.badKey++
    if(k<0||r.cost!==costs[k]) errors.categoryOrCost++
    if(![r.made,r.sold,r.waste,r.cost].every(Number.isInteger)) errors.type++
    if(r.made<=0||r.made>73||r.sold<0||r.sold>r.made||r.waste<0||r.cost<=0) errors.range++
    if(r.sold+r.waste!==r.made) errors.balance++
  }
  show("Audit",{rows:rows.length,errors})
  if(rows.length!==360||Object.values(errors).some(x=>x)) throw Error("Audit failed")
}
check(raw)
if(!bakery.getCollectionNames().includes("batches")) bakery.createCollection("batches")
const b=bakery.batches
if(!b.countDocuments()) b.insertMany(raw)
const stored=b.find().sort({_id:1}).toArray()
if(JSON.stringify(stored)!==JSON.stringify(raw)) throw Error("Use a fresh database")
check(stored)
const period={day:{$gte:new Date("2026-07-01"),$lt:new Date("2026-09-29")}}
show("Days for masala buns",b.countDocuments({...period,product:"Masala bun"}))
const losses=b.aggregate([
  {$match:period},
  {$group:{_id:"$product",days:{$sum:1},made:{$sum:"$made"},sold:{$sum:"$sold"},
    discarded:{$sum:"$waste"},wasteINR:{$sum:{$multiply:["$waste","$cost"]}}}},
  {$sort:{wasteINR:-1,_id:1}}
]).toArray()
show("P1 | Discard cost",losses)
const risks=b.aggregate([
  {$match:period},
  {$project:{product:1,weekend:{$in:[{$dayOfWeek:"$day"},[1,7]]},
    sellout:{$cond:[{$eq:["$sold","$made"]},1,0]}}},
  {$group:{_id:{product:"$product",weekend:"$weekend"},days:{$sum:1},fullSales:{$sum:"$sellout"}}},
  {$match:{days:{$gte:20}}},
  {$set:{pct:{$round:[{$multiply:[100,{$divide:["$fullSales","$days"]}]},2]}}},
  {$sort:{pct:-1,"_id.product":1,"_id.weekend":1}}
]).toArray()
show("P2 | Sellout frequency",risks)
const control=stored.reduce((a,r)=>{
  a.made+=r.made; a.sold+=r.sold; a.discarded+=r.waste
  a.wasteINR+=(r.made-r.sold)*r.cost
  a.fullSales+=Number(r.waste===0)
  return a
},{made:0,sold:0,discarded:0,wasteINR:0,fullSales:0})
show("Source totals",control)
const sum=(rows,k)=>rows.reduce((a,r)=>a+r[k],0)
if(["made","sold","discarded","wasteINR"].some(k=>sum(losses,k)!==control[k])||
 sum(losses,"days")!==360||sum(risks,"days")!==360||sum(risks,"fullSales")!==control.fullSales) throw Error("Mismatch")
print("A2 PASS")
})()
