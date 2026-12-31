<script setup lang="ts">
import {ref,computed,watch,onMounted,nextTick} from 'vue'
import {GraduationCap,Calculator,FlaskConical,Network,BookOpen,Settings,Download,Upload,Plus,Check,Search,Ellipsis,Target,Pencil,X,Trash2,CodeXml,Sigma,ChartNoAxesCombined,Library,Cloud,RotateCcw,ClipboardList,ChevronDown,SlidersHorizontal,Brain} from 'lucide-vue-next'
import {norm,key,autoMajor,isMajor,report,validCode,validPrefs,parseData,points,labels,order,graded,target,sum,seasons} from './gpa.ts'
import type {Course,Data,Prefs} from './gpa.ts'
import {catalog,initial} from './sample'
import Overview from './Overview.vue'
import Roadmap from './Roadmap.vue'
const storeKey='york-gpa-v1',failed=ref(false)
function read(){
 try{const raw=localStorage.getItem(storeKey);if(raw)return parseData(raw)}catch{failed.value=true}
 return initial(false)
}
const data=ref<Data>(read())
const copying=<T,>(d:T):T=>JSON.parse(JSON.stringify(d))
const prefs=computed(()=>data.value.prefs)
const view=ref('Calculator'),scenario=computed(()=>view.value==='What-if')
const nav=[{label:'Calculator',icon:Calculator},{label:'What-if',icon:FlaskConical},{label:'Prerequisites',icon:Network}]
const rows=computed(()=>scenario.value&&data.value.plan!==null?data.value.plan:data.value.rows)
const stats=computed(()=>report(rows.value,prefs.value)),actual=computed(()=>report(data.value.rows,prefs.value))
const term=ref(''),filter=ref(''),searching=ref(false),searchEl=ref<HTMLInputElement>()
const terms=computed(()=>[...new Set(rows.value.map(c=>c.term))].sort((a,b)=>order(b)-order(a)))
const visible=computed(()=>rows.value.filter(c=>(!term.value||c.term===term.value)&&(c.code+c.title).toLowerCase().replaceAll(' ','').includes(filter.value.toLowerCase().replaceAll(' ',''))).sort((a,b)=>order(b.term)-order(a.term)))
watch(data,()=>{try{localStorage.setItem(storeKey,JSON.stringify(data.value));failed.value=false}catch{failed.value=true}},{deep:true})
function resetFilter(){term.value='';filter.value='';searching.value=false}
function go(s:string){
 resetFilter()
 if(s==='What-if'&&data.value.plan===null)data.value.plan=copying(data.value.rows)
 view.value=s
}
function changed(){
 if(!terms.value.includes(term.value))term.value=''
}
function showSearch(){searching.value=!searching.value;filter.value='';nextTick(()=>searchEl.value?.focus())}
const dialog=ref<HTMLDialogElement>(),mode=ref(''),error=ref(''),msg=ref('')
let timer:number
function notify(s:string){msg.value=s;clearTimeout(timer);timer=window.setTimeout(()=>msg.value='',3200)}
function open(m:string){
 mode.value=m;error.value=''
 if(!dialog.value?.open)dialog.value?.showModal()
 nextTick(()=>{if(dialog.value){dialog.value.scrollTop=0;dialog.value.querySelector<HTMLInputElement>('[autofocus]')?.focus()}})
}
function close(){dialog.value?.close();mode.value=''}
function switchSample(){
 data.value={...initial(!data.value.sample),prefs:copying(prefs.value)}
 go('Calculator');close()
}
const input=ref<HTMLInputElement>(),incoming=ref<Data>()
async function importFile(e:Event){
 const field=e.target as HTMLInputElement,file=field.files?.[0];field.value=''
 if(!file)return
 try{if(file.size>5000000)throw Error();incoming.value=parseData(await file.text());open('Import courses')}
 catch{open('Import failed')}
}
function replaceData(){if(incoming.value){data.value=incoming.value;go('Calculator');close();notify('Backup imported')}}
function download(){
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([JSON.stringify(data.value,null,2)],{type:'application/json'}))
 link.download='york-gpa'+(data.value.sample?'-sample':'')+'.json'
 link.click();setTimeout(()=>URL.revokeObjectURL(link.href),3000)
}
function freshTerm(){
 const d=new Date(),m=d.getMonth()
 return [m<4?'Winter':m<8?'Summer':'Fall',d.getFullYear()] as const
}
const season=ref<string>('Fall'),year=ref(2026),edit=ref<Course>({id:'',term:'',title:'',code:'',grade:'',credits:3,major:null})
const draftTerm=computed(()=>season.value+' '+year.value),draftCode=computed(()=>norm(edit.value.code))
const prior=computed(()=>rows.value.find(c=>key(c.code)===key(draftCode.value)&&c.id!==edit.value.id))
const suggestions=computed(()=>catalog.filter(c=>c.code.includes(draftCode.value)||c.title.toLowerCase().includes(edit.value.code.trim().toLowerCase())).slice(0,6))
const suggest=ref(false)
function setCourse(c:{code:string,title:string,credits:number}){
 Object.assign(edit.value,{code:c.code,title:c.title,credits:c.credits,major:null});suggest.value=false
}
function typeCode(){
 const match=catalog.find(c=>c.code===draftCode.value)
 suggest.value=!!edit.value.code&&!match
 edit.value.title=match?.title??''
 edit.value.credits=match?.credits??3
 edit.value.major=null
}
function start(c?:Course,code=''){
 const def=c?.term||term.value
 season.value=def?.split(' ')[0]||freshTerm()[0];year.value=Number(def?.split(' ')[1])||freshTerm()[1]
 edit.value=c?{...c}:{id:'',code:'',title:'',grade:'',term:'',credits:3,major:null}
 if(code)setCourse(catalog.find(i=>i.code===code)??{code,title:'',credits:3})
 suggest.value=false;open(c?'Edit course':'Add course')
}
function save(){
 if(!validCode(draftCode.value)){error.value='Enter a subject and four digits, such as EECS 2030.';return}
 if(rows.value.some(c=>c.id!==edit.value.id&&c.term===draftTerm.value&&key(c.code)===key(draftCode.value))){error.value='This course already exists in this term. Edit it or choose another term for the retake.';return}
 const v={...edit.value,code:draftCode.value,term:draftTerm.value}
 if(v.id)rows.value.splice(rows.value.findIndex(c=>c.id===v.id),1,v)
 else{v.id=crypto.randomUUID();rows.value.unshift(v)}
 if(view.value==='Prerequisites')go('Calculator')
 if(term.value!==v.term)term.value=''
 filter.value='';changed();close();notify(scenario.value?'Scenario updated':'Course saved')
}
function remove(){
 const index=rows.value.findIndex(c=>c.id===edit.value.id)
 if(index>=0)rows.value.splice(index,1)
 changed();close();notify('Course removed')
}
const draft=ref<Prefs>(copying(prefs.value))
function settings(){draft.value=copying(prefs.value);open('Settings')}
function saveSettings(){
 draft.value.dept=draft.value.dept.trim().toUpperCase()
 if(!validPrefs(draft.value)){error.value='Use a subject of 2–8 letters or leave it blank.';return}
 data.value.prefs=copying(draft.value);close();notify('Settings saved')
}
const fmt=(value:number|null)=>value==null?'—':value.toFixed(2)
const bars=computed(()=>[
 {label:'Cumulative GPA',value:stats.value.overall.value,goal:prefs.value.goal,color:'var(--red)'},
 {label:'Last '+prefs.value.window+' credits',value:stats.value.recent.value,goal:prefs.value.recent,color:'var(--purple)'}
])
const left=ref(0),goal=ref(7.5),scope=ref<'overall'|'major'>('overall')
const result=computed(()=>target(stats.value[scope.value],goal.value,left.value))
function solver(){
 scope.value='overall';left.value=Math.max(0,prefs.value.total-stats.value.earned)
 goal.value=prefs.value.goal;open('Target calculator')
}
const newGrade=ref('A')
const ranks=computed(()=>stats.value.list.map(c=>({c,change:(points[newGrade.value]-points[c.grade])*c.credits/stats.value.overall.credits})).filter(i=>i.change>0).sort((a,b)=>b.change-a.change))
function simulate(c:Course){
 if(!scenario.value)go('What-if')
 start(undefined,c.code);edit.value={...c,id:'',grade:newGrade.value}
 if(order(draftTerm.value)<=order(c.term)){year.value=Number(c.term.slice(-4))+1;season.value='Winter'}
}
function toggleMajor(c:Course){
 const next=!isMajor(c,prefs.value.dept)
 c.major=next===autoMajor(c.code,prefs.value.dept)?null:next
 changed()
}
const iconFor=(code:string)=>({EECS:CodeXml,MATH:Sigma,ECON:ChartNoAxesCombined,PSYC:Brain} as Record<string,typeof Sigma>)[code.split(' ')[0]]??Library
const hue=(grade:string)=>!Object.hasOwn(points,grade)?'neutral':points[grade]>=8?'green':points[grade]>=6?'blue':points[grade]>=2?'gold':'red'
const replaced=(c:Course)=>graded(c)&&!stats.value.list.some(x=>x.id===c.id)
function resetPlan(){data.value.plan=copying(data.value.rows);resetFilter();close()}
const groups=['EECS 1001','EECS 1012|EECS 1015','EECS 1019','EECS 1022','MATH 1300','MATH 1310','MATH 1090','MATH 2030','EECS 2001','EECS 2030','EECS 2101','EECS 2021','EECS 2031','EECS 3000','EECS 3101','EECS 3311','EECS 3221|EECS 3215','EECS 3401|EECS 3421|EECS 3461']
const completed=computed(()=>new Set(stats.value.completed.map(c=>key(c.code))))
const checklist=computed(()=>groups.map(g=>({name:g.replaceAll('|',' or '),done:g.split('|').some(s=>completed.value.has(s))})))
const eecsCredits=(level:string)=>sum(stats.value.completed.filter(c=>key(c.code).startsWith('EECS '+level)))
onMounted(()=>{if(failed.value)notify('Could not read local data. Check your backup.')})
</script>

<template>
<header><div class="wrap head">
 <button class="brand" @click="go('Calculator')" aria-label="York GPA home"><span class="logo"><GraduationCap :size="27" :stroke-width="2.15"/></span>York<span>GPA</span></button>
 <nav><button v-for="item in nav" :key="item.label" :class="{active:view===item.label}" @click="go(item.label)"><component :is="item.icon" :size="18"/>{{item.label}}</button></nav>
 <div class="tools"><button @click="open('Grade scale')"><BookOpen :size="18"/><span>Grade scale</span></button><i></i><button aria-label="Settings" @click="settings"><Settings :size="20"/></button></div>
</div></header>
<main class="wrap">
 <div class="pagehead">
  <div class="title"><h1>{{scenario?'What-if planner':view==='Calculator'?'GPA calculator':'Prerequisites'}}</h1>
   <button v-if="data.sample" class="sample" @click="open('Start fresh?')" title="Clear sample data and start fresh">Sample data <X :size="14"/></button>
  </div>
  <div class="actions">
   <input hidden type="file" ref="input" accept="application/json,.json" @change="importFile">
   <button class="btn" @click="input?.click()"><Upload/>Import</button><button class="btn" @click="download"><Download/>Export</button>
  </div>
 </div>
 <div v-if="failed" class="notice">Browser storage unavailable. Export your courses before leaving.</div>
 <Roadmap v-if="view==='Prerequisites'" :stats="actual" @add="code=>start(undefined,code)"/>
 <template v-else>
  <div class="notice" v-if="scenario"><FlaskConical/><div><b>Trying expected grades</b><br>Changes here stay in a separate copy. Your recorded GPA is {{fmt(actual.overall.value)}} overall and {{fmt(actual.major.value)}} in your major. Reset to copy your latest transcript.</div><button class="btn" @click="open('Reset scenario?')"><RotateCcw/>Reset</button></div>
  <Overview :stats="stats" @info="open('How GPA works')"/>
  <div class="layout">
   <section class="panel courses">
    <div class="toolbar">
     <h2>{{scenario?'Scenario courses':'My courses'}} <span class="count">{{visible.length}}</span></h2>
     <button class="icon" @click="showSearch" aria-label="Search courses" :class="{active:searching}"><Search :size="19"/></button>
     <select class="select" v-model="term" aria-label="Filter courses by term"><option value="">All terms</option><option v-for="t in terms" :key="t">{{t}}</option></select>
     <button class="btn primary" @click="start()"><Plus/>Add course</button>
    </div>
    <div v-if="searching" class="searchbar"><input ref="searchEl" v-model="filter" placeholder="Search by course code or title" @keydown.esc="showSearch"><button class="icon" @click="showSearch" aria-label="Close search"><X :size="18"/></button></div>
    <div class="grid headings"><span>Course</span><span>Term</span><span>Credits</span><span>Grade</span><span>Major</span><span></span></div>
    <div v-for="c in visible" :key="c.id" class="grid course" :class="{replaced:replaced(c)}">
     <button class="course-name" @click="start(c)">
      <span class="subject" :class="c.code.split(' ')[0]"><component :is="iconFor(c.code)" :size="20" :stroke-width="2.15"/></span>
      <span class="course-text"><strong>{{c.code}}</strong><small :title="c.title">{{replaced(c)?'Previous attempt · excluded':c.title||'Custom course'}}</small><small class="compact">{{c.term}} · {{c.credits}} cr</small></span>
     </button>
     <span>{{c.term}}</span><span>{{c.credits}}</span>
     <span class="grade" :class="hue(c.grade)">{{c.grade||'—'}}<ChevronDown :size="13"/>
      <select v-model="c.grade" :aria-label="'Grade for '+c.code+' '+c.term" @change="changed">
       <option v-for="(_,g) in points" :key="g" :value="g">{{g}}</option>
       <option v-for="(label,g) in labels" :key="g" :value="g">{{label}}</option>
      </select>
     </span>
     <button class="major" :class="{yes:isMajor(c,prefs.dept)}" role="checkbox" :aria-checked="isMajor(c,prefs.dept)" :aria-label="'Count '+c.code+' in major GPA'" @click="toggleMajor(c)"><Check v-if="isMajor(c,prefs.dept)" :size="14" :stroke-width="3"/></button>
     <button class="icon" :aria-label="'Edit or remove '+c.code" @click="start(c)"><Ellipsis :size="19"/></button>
    </div>
    <div v-if="!visible.length" class="empty"><Library/><h2>{{rows.length?'No matches':'Add your first course'}}</h2><p>{{rows.length?'Try a different term or course code.':'Enter grades from your York transcript to calculate your GPA.'}}</p>
     <button class="btn" @click="rows.length?resetFilter():start()">{{rows.length?'Show all courses':'Add course'}}</button>
     <button v-if="!rows.length&&!data.sample&&!scenario" class="link" @click="open('Load sample data?')">Try sample data</button>
    </div>
    <div class="foot"><Cloud :size="16"/>{{failed?'Export to save a copy':'Saved in this browser'}}<button class="link" @click="open('How GPA works')">How GPA works</button></div>
   </section>
   <aside>
    <section class="panel side">
     <div class="sidehead"><Target class="red"/><h2>GPA goals</h2><button class="icon" @click="settings" aria-label="Edit GPA goals"><Pencil :size="16"/></button></div>
     <div class="goal" v-for="(b,i) in bars" :key="b.label" :style="{'--accent':b.color}">
      <div class="between"><span>{{b.label}}</span><span><b>{{fmt(b.value)}}</b> / {{fmt(b.goal)}}</span></div>
      <div class="track"><div :style="{width:Math.min(100,(b.value??0)/(b.goal||1)*100)+'%'}"></div></div>
      <small v-if="b.value===null">No graded credits yet</small>
      <small v-else-if="i===1&&stats.recent.credits<prefs.window">Based on {{stats.recent.credits}} of {{prefs.window}} graded credits</small>
      <small v-else-if="b.value>=b.goal" class="good"><Check :size="15"/>Goal reached</small>
      <small v-else>{{fmt(b.goal-b.value)}} points to goal</small>
     </div>
     <button class="btn wide" @click="solver"><Calculator/>Target calculator</button>
    </section>
    <section class="panel side">
     <div class="sidehead"><GraduationCap class="purple"/><h2>Degree progress</h2><button class="icon" aria-label="Degree settings" @click="settings"><SlidersHorizontal :size="17"/></button></div>
     <div class="goal"><div class="between"><span><b>{{stats.earned}}</b> / {{prefs.total}} credits</span><b>{{Math.round(stats.earned/prefs.total*100)}}%</b></div>
      <div class="track"><div :style="{width:Math.min(100,stats.earned/prefs.total*100)+'%',background:'var(--purple)'}"></div></div>
      <small>{{Math.max(0,prefs.total-stats.earned)}} credits remaining</small>
     </div>
     <button class="btn wide" @click="open('Degree checklist')"><ClipboardList/>View checklist</button>
    </section>
    <button class="panel sidehead shortcut" @click="open('Retake impact')"><RotateCcw :size="19"/>Retake impact</button>
   </aside>
  </div>
 </template>
 <footer>Independent York University planning tool · Estimates only <button class="link" @click="open('How GPA works')">Calculation rules</button></footer>
</main>
<div class="toast" v-if="msg" role="status">{{msg}}</div>
<dialog ref="dialog" @cancel="close" @click.self="close" aria-labelledby="modal-title">
 <div class="modal" v-if="mode">
  <div class="between"><h2 id="modal-title">{{mode}}</h2><button class="icon" aria-label="Close dialog" @click="close"><X :size="20"/></button></div>
  <form v-if="['Add course','Edit course'].includes(mode)" @submit.prevent="save">
   <p v-if="data.sample" class="hint">You’re editing sample data. <button type="button" class="link" @click="open('Start fresh?')">Start fresh</button> for your own transcript.</p>
   <label class="relative">Course code<input autofocus required placeholder="EECS 2030" maxlength="26" v-model="edit.code" @input="typeCode" @blur="suggest=false" @keydown.esc.prevent.stop="suggest=false" autocomplete="off">
    <span class="suggestions" v-if="suggest&&suggestions.length"><button type="button" v-for="c in suggestions" :key="c.code" @mousedown.prevent @click="setCourse(c)"><b>{{c.code}}</b> {{c.title}}</button></span>
   </label>
   <label>Course title (optional)<input v-model.trim="edit.title" maxlength="160" placeholder="Course name"></label>
   <div class="pair"><label>Term<select v-model="season"><option v-for="s in seasons" :key="s">{{s}}</option></select></label>
   <label>Year<input type="number" min="1900" max="2099" v-model.number="year" required></label></div>
   <div class="pair"><label>Credits<input required type="number" min="0.01" max="99" step=".01" v-model.number="edit.credits"></label>
   <label>{{scenario?'Expected grade':'Grade'}}<select v-model="edit.grade"><option value="">Pending</option><option v-for="(_,g) in points" :key="g" :value="g">{{g}}</option><option v-for="(l,g) in labels" :key="g" :value="g" :hidden="g===''">{{l}}</option></select></label></div>
   <label>Major GPA<select v-model="edit.major"><option :value="null">Automatic · {{autoMajor(draftCode,prefs.dept)?'included':'excluded'}}</option><option :value="true">Include in major</option><option :value="false">Exclude from major</option></select></label>
   <p v-if="prior" class="hint">Also recorded in {{prior.term}}. Only the latest completed attempt counts.</p>
   <div class="actions"><button v-if="edit.id" type="button" class="link red" @click="open('Remove course?')"><Trash2 :size="16"/>Remove</button><button type="button" class="btn" @click="close">Cancel</button><button class="btn primary">{{edit.id?'Save changes':'Add course'}}</button></div>
  </form>
  <form v-else-if="mode==='Settings'" @submit.prevent="saveSettings">
   <label>Major subject<input v-model="draft.dept" placeholder="Manual selection" maxlength="8" style="text-transform:uppercase"></label>
   <p>Use a subject code such as EECS, MATH or ECON. Leave blank for manual selection. Your course overrides stay in place.</p>
   <div class="pair"><label>Cumulative goal<input type="number" min="0" max="9" step=".01" required v-model.number="draft.goal"></label><label>Recent GPA goal<input type="number" min="0" max="9" step=".01" required v-model.number="draft.recent"></label></div>
   <div class="pair"><label>Recent credits<input type="number" min=".5" max="300" step=".5" required v-model.number="draft.window"></label><label>Degree credits<input type="number" min="1" max="500" step=".5" required v-model.number="draft.total"></label></div>
   <p>The recent GPA uses your latest graded credits as an estimate for the last two years. Confirm the exact window with your program.</p>
   <div class="actions"><button type="button" class="link red" @click="open('Start fresh?')">Clear data</button><button class="btn primary">Save settings</button></div>
  </form>
  <template v-else-if="mode==='Target calculator'">
   <label>Calculate for<select v-model="scope" @change="left=scope==='major'?0:Math.max(0,prefs.total-stats.earned)"><option value="overall">Cumulative GPA</option><option value="major">Major GPA</option></select></label>
   <p>Starting from {{fmt(stats[scope].value)}} across {{stats[scope].credits}} graded credits{{scenario?' in this scenario':''}}.</p>
   <div class="pair"><label>Target GPA<input type="number" min="0" max="9" step=".01" v-model.number="goal"></label><label>New {{scope==='major'?'major ':''}}credits<input type="number" min="0" max="1000" step=".5" v-model.number="left"></label></div>
   <div class="answer" v-if="typeof goal==='number'&&typeof left==='number'&&goal>=0&&goal<=9&&left>=0&&left<=1000">
    <h2>{{result.best===null?'Enter new credits':!result.possible?'Not reachable':result.need===null?'Goal reached':(Math.ceil(result.need*100-1e-8)/100).toFixed(2)+' / 9.00 needed'}}</h2>
    <p v-if="result.best!==null">{{left?'Highest possible GPA with all A+ grades':'With no new credits, your GPA stays at'}} {{fmt(result.best)}}.</p>
   </div><p class="red" v-else>Enter a GPA from 0 to 9 and 0–1000 new credits.</p>
   <p>Count only additional graded credits. Adjust the estimate for pass/fail courses or transfer credits. Use What-if to model retakes.</p>
   <button class="btn primary wide" @click="close();go('What-if')"><FlaskConical/>Try expected grades</button>
  </template>
  <template v-else-if="mode==='Grade scale'||mode==='How GPA works'">
   <p>Multiply each grade’s points by the course credits, add the results and divide by the total graded credits. E and F affect GPA but earn no credits.</p>
   <div class="scale"><div v-for="(pt,g) in points" :key="g"><b>{{g}}</b>{{pt}}</div></div>
   <p>Only the latest letter grade per course counts toward GPA. Pending or withdrawn retakes keep the earlier result. Pass/fail, transferred, excluded and pending courses add no GPA points or graded credits.</p>
   <p>EECS defaults exclude courses with a 5 as their second digit and include MATH 1019 and 1028 as cross-listings. Use the Major boxes to override these defaults.</p>
   <p>The recent GPA uses up to {{prefs.window}} credits. A partial term contributes its average in proportion to the credits needed. Term GPA uses attempts still counted in the cumulative GPA.</p>
   <a href="https://www.yorku.ca/science/students/current-students/my-degree/grades/" target="_blank" rel="noopener">York grading guide</a> · <a href="https://lassonde.yorku.ca/student-life/required-advising" target="_blank" rel="noopener">Lassonde advising</a>
  </template>
  <template v-else-if="mode==='Retake impact'">
   <p>Estimated change in cumulative GPA if you replace each grade individually, at the same credit weight. Check retake eligibility before enrolling.</p>
   <label>Expected grade<select v-model="newGrade"><option v-for="(_,g) in points" :key="g">{{g}}</option></select></label>
   <p v-if="!ranks.length">No improvements at this grade.</p>
   <div v-for="r in ranks" :key="r.c.id" class="listrow">{{r.c.code}} ({{r.c.grade}}) <b class="good">+{{fmt(r.change)}}</b><button class="link" @click="simulate(r.c)">Try retake</button></div>
  </template>
  <template v-else-if="mode==='Degree checklist'">
   <p>{{stats.earned}} credits recorded as passed or transferred out of {{prefs.total}}. This estimate assumes all apply to your degree. Review exclusions and electives with your degree audit.</p>
   <template v-if="prefs.dept==='EECS'">
    <h3>BA Honours Computer Science · 2023–24</h3>
    <p>Core courses and selected minimums. General education, electives, exceptions and substitutions need a separate review.</p>
    <div class="listrow">EECS credits<b>{{eecsCredits('')}} / 53</b></div><div class="listrow">4000-level EECS<b>{{eecsCredits('4')}} / 12</b></div>
    <div class="listrow">Overall GPA<b>{{fmt(stats.overall.value)}} / 5.00 required</b></div>
    <div class="listrow" v-for="item in checklist" :key="item.name">{{item.name}}<span :class="{good:item.done}">{{item.done?'Completed':'Needed'}}</span></div>
    <a href="https://lassonde.yorku.ca/wp-content/uploads/2023-2024-Degree-Checklist-BA-H-Computer-Science.pdf" target="_blank" rel="noopener">Full York checklist</a>
   </template>
   <template v-else><h3>Recorded progress</h3><div class="listrow">Credits remaining<b>{{Math.max(0,prefs.total-stats.earned)}}</b></div><p>The course-specific checklist is available for the EECS default only.</p></template>
  </template>
  <template v-else-if="mode==='Import failed'"><p>Choose a valid JSON backup exported by this calculator. Your courses are unchanged.</p><button class="btn wide" @click="input?.click()">Choose another file</button></template>
  <template v-else>
   <p v-if="mode==='Import courses'">Replace this browser’s courses, settings and scenario with the backup containing {{incoming?.rows.length}} courses?</p>
   <p v-else-if="mode==='Remove course?'">Remove {{edit.code}} from {{edit.term}}? Earlier attempts may count again.</p>
   <p v-else-if="mode==='Reset scenario?'">Replace your what-if changes with a fresh copy of your recorded courses?</p>
   <p v-else-if="mode==='Load sample data?'">Replace the empty transcript and any scenario with fictional examples?</p>
   <p v-else>Remove all {{data.sample?'sample ':''}}courses and what-if changes from this browser? Export first to keep a copy. Your settings will stay.</p>
   <div class="actions"><button class="btn" @click="close">Cancel</button>
    <button class="btn primary" v-if="mode==='Import courses'" @click="replaceData">Import backup</button>
    <button class="btn primary" v-else-if="mode==='Remove course?'" @click="remove">Remove</button>
    <button class="btn primary" v-else-if="mode==='Reset scenario?'" @click="resetPlan">Reset</button>
    <button class="btn primary" v-else-if="mode==='Load sample data?'" @click="switchSample">Load sample</button>
    <button class="btn primary" v-else @click="data={...initial(false),prefs:copying(prefs)};go('Calculator');close()">Start fresh</button>
   </div>
  </template>
  <p class="red" role="alert" v-if="error">{{error}}</p>
 </div>
</dialog>
</template>
