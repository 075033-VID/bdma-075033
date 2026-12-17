// Terminal walkthrough. Execute from this folder with mongosh --quiet --file walkthrough.js
(() => {
const section=(title,source)=>{print("\x1b[2J\x1b[H\x1b[36m"+title+"  |  MongoDB "+db.version()+"\x1b[0m\n");print(source);print("\n\x1b[32mRESULT\x1b[0m")}
section("A2   /   01   Generate product days  |  mongosh","const bakery=db.getSiblingDB(\"VG_Bakery_A2\")\nconst show=(label,x)=>{print(label); if(Array.isArray(x)&&x.length)\n  x.forEach(row=>print(JSON.stringify(row))); else print(JSON.stringify(x,null,2))}\nconst names=[\"Milk bread\",\"Masala bun\",\"Brownie\",\"Croissant\"]\nconst costs=[24,12,30,42]\nconst raw=[]\nlet seed=71\nfunction draw(n){\n  seed=seed*16807%2147483647\n  return seed%n\n}\nfor(let d=1;d<=90;d++){\n  const day=new Date(Date.UTC(2026,6,d))\n  const weekend=[0,6].includes(day.getUTCDay())\n  for(let k=0;k<4;k++){\n    const made=[70,60,45,35][k]+draw(7)-3\n    const demand=[65,59,35,31][k]+draw(21)-10+(weekend?[1,12,6,4][k]:0)\n    const sold=Math.min(made,demand)\n    raw.push({_id:day.toISOString().slice(0,10)+\"_\"+k,day,product:names[k],\n      made,sold,waste:made-sold,cost:costs[k]})\n  }\n}\nprintjson({rows:raw.length,first:raw[0]})")
const bakery=db.getSiblingDB("VG_Bakery_A2")
const show=(label,x)=>{print(label); if(Array.isArray(x)&&x.length)
  x.forEach(row=>print(JSON.stringify(row))); else print(JSON.stringify(x,null,2))}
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
printjson({rows:raw.length,first:raw[0]})
section("A2   /   02   Validate production records  |  mongosh","function check(rows){\n  const keys=new Set(), ids=new Set()\n  const errors={duplicate:0,missing:0,date:0,categoryOrCost:0,type:0,range:0,balance:0,badKey:0}\n  for(const r of rows){\n    if([\"_id\",\"day\",\"product\",\"made\",\"sold\",\"waste\",\"cost\"].some(k=>r[k]==null)) errors.missing++\n    if(!(r.day instanceof Date && r.day>=new Date(\"2026-07-01\")&&r.day<new Date(\"2026-09-29\"))){errors.date++;continue}\n    const k=names.indexOf(r.product), key=r.day.toISOString().slice(0,10)+\"_\"+k\n    if(keys.has(key)||ids.has(r._id)) errors.duplicate++\n    keys.add(key); ids.add(r._id)\n    if(r._id!==key) errors.badKey++\n    if(k<0||r.cost!==costs[k]) errors.categoryOrCost++\n    if(![r.made,r.sold,r.waste,r.cost].every(Number.isInteger)) errors.type++\n    if(r.made<=0||r.made>73||r.sold<0||r.sold>r.made||r.waste<0||r.cost<=0) errors.range++\n    if(r.sold+r.waste!==r.made) errors.balance++\n  }\n  show(\"Audit\",{rows:rows.length,errors})\n  if(rows.length!==360||Object.values(errors).some(x=>x)) throw Error(\"Audit failed\")\n}\ncheck(raw)")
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
section("A2   /   03   Insert and recheck stored records  |  mongosh","if(!bakery.getCollectionNames().includes(\"batches\")) bakery.createCollection(\"batches\")\nconst b=bakery.batches\nif(!b.countDocuments()) b.insertMany(raw)\nconst stored=b.find().sort({_id:1}).toArray()\nif(JSON.stringify(stored)!==JSON.stringify(raw)) throw Error(\"Use a fresh database\")\ncheck(stored)\nprintjson({database:bakery.getName(),stored:b.countDocuments()})")
if(!bakery.getCollectionNames().includes("batches")) bakery.createCollection("batches")
const b=bakery.batches
if(!b.countDocuments()) b.insertMany(raw)
const stored=b.find().sort({_id:1}).toArray()
if(JSON.stringify(stored)!==JSON.stringify(raw)) throw Error("Use a fresh database")
check(stored)
printjson({database:bakery.getName(),stored:b.countDocuments()})
section("A2   /   04   Count masala bun days  |  mongosh","const period={day:{$gte:new Date(\"2026-07-01\"),$lt:new Date(\"2026-09-29\")}}\nshow(\"Days for masala buns\",b.countDocuments({...period,product:\"Masala bun\"}))")
const period={day:{$gte:new Date("2026-07-01"),$lt:new Date("2026-09-29")}}
show("Days for masala buns",b.countDocuments({...period,product:"Masala bun"}))
section("A2   /   05   P1  Cost of discarded units  |  mongosh","const losses=b.aggregate([\n  {$match:period},\n  {$group:{_id:\"$product\",days:{$sum:1},made:{$sum:\"$made\"},sold:{$sum:\"$sold\"},\n    discarded:{$sum:\"$waste\"},wasteINR:{$sum:{$multiply:[\"$waste\",\"$cost\"]}}}},\n  {$sort:{wasteINR:-1,_id:1}}\n]).toArray()\nshow(\"P1 | Discard cost\",losses)")
const losses=b.aggregate([
  {$match:period},
  {$group:{_id:"$product",days:{$sum:1},made:{$sum:"$made"},sold:{$sum:"$sold"},
    discarded:{$sum:"$waste"},wasteINR:{$sum:{$multiply:["$waste","$cost"]}}}},
  {$sort:{wasteINR:-1,_id:1}}
]).toArray()
show("P1 | Discard cost",losses)
section("A2   /   06   P2  Sellout frequency  |  mongosh","const risks=b.aggregate([\n  {$match:period},\n  {$project:{product:1,weekend:{$in:[{$dayOfWeek:\"$day\"},[1,7]]},\n    sellout:{$cond:[{$eq:[\"$sold\",\"$made\"]},1,0]}}},\n  {$group:{_id:{product:\"$product\",weekend:\"$weekend\"},days:{$sum:1},fullSales:{$sum:\"$sellout\"}}},\n  {$match:{days:{$gte:20}}},\n  {$set:{pct:{$round:[{$multiply:[100,{$divide:[\"$fullSales\",\"$days\"]}]},2]}}},\n  {$sort:{pct:-1,\"_id.product\":1,\"_id.weekend\":1}}\n]).toArray()\nshow(\"P2 | Sellout frequency\",risks)")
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
section("A2   /   07   Reconcile both analyses  |  mongosh","const control=stored.reduce((a,r)=>{\n  a.made+=r.made; a.sold+=r.sold; a.discarded+=r.waste\n  a.wasteINR+=(r.made-r.sold)*r.cost\n  a.fullSales+=Number(r.waste===0)\n  return a\n},{made:0,sold:0,discarded:0,wasteINR:0,fullSales:0})\nshow(\"Source totals\",control)\nconst sum=(rows,k)=>rows.reduce((a,r)=>a+r[k],0)\nif([\"made\",\"sold\",\"discarded\",\"wasteINR\"].some(k=>sum(losses,k)!==control[k])||\n sum(losses,\"days\")!==360||sum(risks,\"days\")!==360||sum(risks,\"fullSales\")!==control.fullSales) throw Error(\"Mismatch\")\nprint(\"A2 PASS\")")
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
