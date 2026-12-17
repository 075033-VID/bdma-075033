// Vidit Garg | Campus library circulation | mongosh
(() => {
const lib=db.getSiblingDB("VG_CampusLibrary_A1")
const show=(label,x)=>print(label+"\n"+JSON.stringify(x,null,2))
const date=n=>new Date(Date.UTC(2026,0,1+n))
const asOf=date(163)
const books=["Financial Accounting","Business Statistics","Consumer Behaviour","Operations Planning","Corporate Finance","Data Management","Brand Strategy","Inventory Control","Investment Analysis","Business Forecasting"].map((title,i)=>({
  _id:"B"+(101+i), title, subject:["Finance","Analytics","Marketing","Operations"][i%4]
}))
const raw=[]
for(let i=0;i<120;i++){
  const round=Math.floor(i/10), start=14*round+i%3
  raw.push({_id:"L"+(1001+i),bookId:books[i%10]._id,
    reader:{code:"R"+(101+(7*i)%37),course:["BDA","PGDM","IB"][(7*i%37)%3]},
    issued:date(start),due:date(start+7),returned:date(start+2+(i*7+round)%11)>asOf?null:date(start+2+(i*7+round)%11)})
}
// Controlled defects for the audit exercise
raw[0].reader.course=" bda "
raw[1].issued="2026-01-02"
raw[2].due=date(12)
raw[3].bookId="B999"
delete raw[4].reader.code
raw[5].returned=date(0)
raw[6].issued="2026-02-30"
raw.push(raw[7])
const valid=x=>x instanceof Date && x>=date(0)&&x<=asOf
function audit(rows){
  const ids=new Set(),events=new Set(),issues={}
  for(const r of rows){
    const flag=key=>(issues[key]??=[]).push(r._id)
    if(!/^L1[0-9]{3}$/.test(r._id)) flag("invalidId")
    const event=r.bookId+"|"+String(r.issued)
    if(ids.has(r._id)||events.has(event)) flag("duplicate")
    ids.add(r._id); events.add(event)
    if(!books.some(b=>b._id===r.bookId)) flag("unknownBook")
    if(!/^R1(0[1-9]|[12][0-9]|3[0-7])$/.test(r.reader.code)) flag("missingOrBadReader")
    if(!["BDA","PGDM","IB"].includes(r.reader.course)) flag("course")
    if(!valid(r.issued)) flag("issueDate")
    else {
      if(!valid(r.due)||r.due-r.issued!==7*86400000) flag("dueDate")
      if(r.returned!==null&&(!valid(r.returned)||r.returned<r.issued)) flag("returnDate")
    }
  }
  return {rows:rows.length,issues}
}
if(new Set(books.map(b=>b._id)).size!==10||books.some(b=>!/^B1(0[1-9]|10)$/.test(b._id)||!b.title||!["Finance","Analytics","Marketing","Operations"].includes(b.subject))) throw Error("Invalid catalogue")
show("Before",audit(raw))
const loans=[],seen=new Set()
for(const original of raw){
  if(seen.has(original._id)) continue
  seen.add(original._id)
  const r={...original,reader:{...original.reader}}
  r.reader.course=r.reader.course.trim().toUpperCase()
  if(typeof r.issued==="string"){
    const parsed=new Date(r.issued)
    if(!valid(parsed)||parsed.toISOString().slice(0,10)!==r.issued) continue
    r.issued=parsed
  }
  r.due=new Date(r.issued.getTime()+7*86400000)
  if(Object.keys(audit([r]).issues).length===0) loans.push(r)
}
const after=audit(loans)
show("After",after)
if(loans.length!==116||Object.keys(after.issues).length) throw Error("Audit failed")
for(const b of books){
  const history=loans.filter(r=>r.bookId===b._id).sort((x,y)=>x.issued-y.issued)
  for(let i=1;i<history.length;i++)
    if(!history[i-1].returned||history[i-1].returned>history[i].issued) throw Error("Overlapping loans")
}
for(const [name,rows] of [["books",books],["loans",loans]]){
  if(!lib.getCollectionNames().includes(name)) lib.createCollection(name)
  const col=lib.getCollection(name)
  if(col.countDocuments()===0) col.insertMany(rows)
  if(JSON.stringify(col.find().sort({_id:1}).toArray())!==JSON.stringify(rows)) throw Error("Check existing data in "+name)
}
show("Sample loan",lib.loans.findOne({_id:"L1001"}))
show("Sample book",lib.books.findOne({_id:"B101"}))
const total=lib.loans.countDocuments({})
const open=lib.loans.countDocuments({returned:null})
const late=lib.loans.countDocuments({returned:{$type:"date"},$expr:{$gt:["$returned","$due"]}})
show("Q1 | Loan status",{total,open,lateReturns:late,onTime:total-open-late})
show("Q2 | Overdue at snapshot",lib.loans.find({returned:null,due:{$lt:asOf}},{bookId:1,due:1}).sort({due:1,_id:1}).toArray())
show("Q3 | Latest three BDA loans",lib.loans.find({"reader.course":"BDA"},{"reader.code":1,issued:1,bookId:1}).sort({issued:-1,_id:1}).limit(3).toArray())
const subjects=lib.loans.aggregate([
  {$lookup:{from:"books",localField:"bookId",foreignField:"_id",as:"book"}},
  {$unwind:"$book"},
  {$group:{_id:"$book.subject",loans:{$sum:1},readers:{$addToSet:"$reader.code"}}},
  {$project:{loans:1,distinctReaders:{$size:"$readers"}}},
  {$sort:{loans:-1,_id:1}}
]).toArray()
show("Q4 | Subject activity",subjects)
if(subjects.reduce((n,x)=>n+x.loans,0)!==total) throw Error("Join did not reconcile")
print("A1 PASS")
})()
