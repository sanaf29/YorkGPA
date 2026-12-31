export const points:Record<string,number>={'A+':9,A:8,'B+':7,B:6,'C+':5,C:4,'D+':3,D:2,E:1,F:0}
export const labels:Record<string,string>={'':'Pending',P:'Pass',U:'Fail (P/F)',W:'Withdrawn',TR:'Transfer',EX:'Excluded'}
export const seasons=['Winter','Summer','Fall']
export type Course={id:string,code:string,title:string,credits:number,term:string,grade:string,major:boolean|null}
export type Prefs={dept:string,goal:number,recent:number,window:number,total:number}
export type Data={version:1,rows:Course[],plan:Course[]|null,prefs:Prefs,sample:boolean}
export const defaults:Prefs={dept:'EECS',goal:7.5,recent:7,window:60,total:120}
export const norm=(code:string)=>code.trim().toUpperCase().replace(/^[A-Z]{2,4}\s*\//,'').replace(/[\s-]/g,'').replace(/^([A-Z]+)(\d{4})$/,'$1 $2')
export const key=(code:string)=>norm(code).replace(/^MATH (1019|1028)$/,'EECS $1')
export function autoMajor(code:string,dept:string){
  const c=dept==='EECS'?key(code):norm(code)
  return !!dept && c.startsWith(dept+' ') && (dept!=='EECS'||c.split(' ')[1][1]!=='5')
}
export const isMajor=(c:Course,d:string)=>c.major??autoMajor(c.code,d)
export const order=(term:string)=>Number(term.split(' ')[1])*3+seasons.indexOf(term.split(' ')[0])
export const graded=(c:Course)=>Object.hasOwn(points,c.grade)
export const passed=(c:Course)=>points[c.grade]>=2||['P','TR'].includes(c.grade)
export function latest(rows:Course[]){
  const seen=new Set<string>()
  return [...rows].reverse().sort((a,b)=>order(b.term)-order(a.term)).filter(c=>{
    if(!graded(c)&&!['P','U','TR'].includes(c.grade))return false
    const k=key(c.code)
    if(seen.has(k))return false
    seen.add(k)
    return true
  })
}
export const sum=(rows:Course[])=>rows.reduce((n,c)=>n+c.credits,0)
export function average(rows:Course[]){
  const list=rows.filter(graded),credits=sum(list),quality=list.reduce((n,c)=>n+c.credits*points[c.grade],0)
  return {credits,quality,value:credits?quality/credits:null}
}
// At the boundary, weight the whole term proportionally so entry order cannot change the estimate.
export function recentGPA(rows:Course[],limit:number){
  let credits=0,quality=0
  for(const t of [...new Set(rows.map(c=>c.term))].sort((a,b)=>order(b)-order(a))){
    const part=average(rows.filter(c=>c.term===t)),used=Math.min(limit-credits,part.credits)
    credits+=used
    quality+=used*(part.value??0)
    if(credits>=limit)break
  }
  return {credits,quality,value:credits?quality/credits:null}
}
export function report(rows:Course[],p:Prefs){
  const active=latest(rows),list=latest(rows.filter(graded)),completed=active.filter(passed)
  const byTerm=[...new Set(list.map(c=>c.term))].reverse().map(term=>({term,...average(list.filter(c=>c.term===term))}))
  return {active,list,completed,earned:sum(completed),overall:average(list),major:average(list.filter(c=>isMajor(c,p.dept))),
    eecs:average(list.filter(c=>autoMajor(c.code,'EECS'))),recent:recentGPA(list,p.window),byTerm}
}
export function target(base:{quality:number,credits:number},goal:number,left:number){
  const total=base.credits+left
  const need=left?(goal*total-base.quality)/left:null
  const best=total?(base.quality+left*9)/total:null
  return {need:need===null?null:Math.max(0,need),best,possible:best!==null&&best+1e-10>=goal}
}
export const validCode=(s:string)=>/^[A-Z]{2,8} \d{4}$/.test(s)
const inRange=(n:number,a:number,b:number)=>Number.isFinite(n)&&n>=a&&n<=b
export function validPrefs(p:Prefs){
  return p&&typeof p.dept==='string'&&/^([A-Z]{2,8})?$/.test(p.dept)&&inRange(p.goal,0,9)&&inRange(p.recent,0,9)&&inRange(p.window,0.5,300)&&inRange(p.total,1,500)
}
export function parseData(raw:string):Data{
  const d=JSON.parse(raw)
  if(d?.version!==1||!validPrefs(d.prefs)||typeof d.sample!=='boolean')throw Error('Invalid settings')
  for(const rows of d.plan===null?[d.rows]:[d.rows,d.plan]){
    const ids=new Set(),terms=new Set()
    if(!Array.isArray(rows)||rows.length>2000)throw Error('Invalid course list')
    for(const c of rows){
      const t=key(c.code)+c.term
      if(typeof c.term!=='string'||!validCode(c.code)||typeof c.title!=='string'||c.title.length>160||typeof c.id!=='string'||!c.id||ids.has(c.id)||terms.has(t)||
        !/^(Winter|Summer|Fall) (19|20)\d\d$/.test(c.term)||!inRange(c.credits,0.01,99)||typeof c.grade!=='string'||
        !(graded(c)||Object.hasOwn(labels,c.grade))||![true,false,null].includes(c.major))throw Error('Invalid course')
      ids.add(c.id);terms.add(t)
    }
  }
  return d
}
