<script setup lang="ts">
import {computed,ref} from 'vue'
import {CheckCircle2,LockKeyhole,Plus,Network,Info} from 'lucide-vue-next'
import map from './roadmap.json'
import {key,report} from './gpa.ts'
const props=defineProps<{stats:ReturnType<typeof report>}>()
defineEmits(['add'])
const text=ref(''),filter=ref('All courses'),focus=ref('EECS 3311')
const passed=computed(()=>new Set(props.stats.completed.map(c=>key(c.code))))
const courses=computed(()=>map.map(c=>{
 const groups=c.needs.map(group=>({items:group,done:group.some(item=>passed.value.has(key(item)))}))
 const gpaMet=!c.gpa||(props.stats.eecs.value??0)>=4.5
 const ready=groups.every(g=>g.done)&&gpaMet
 const status=passed.value.has(c.code)?'Completed':ready&&(!c.note||groups.length)?'Unlocked':c.note?'Review':'Locked'
 return {...c,groups,gpaMet,status}
}))
const shown=computed(()=>courses.value.filter(c=>(filter.value==='All courses'||filter.value===c.status)&&(c.code+c.title).toLowerCase().replaceAll(' ','').includes(text.value.toLowerCase().replaceAll(' ',''))))
const selected=computed(()=>shown.value.find(c=>c.code===focus.value)??shown.value[0])
function follow(c:string){text.value='';filter.value='All courses';focus.value=c}
</script>
<template>
 <div class="notice"><Info/><div>Based on your recorded courses and selected EECS and MATH requirements. Unlocked means the checks shown here are met. Verify exclusions, equivalents and enrolment rules with <a href="https://lassonde.yorku.ca/student-life/required-advising" target="_blank" rel="noopener">Lassonde</a>. <a href="https://coursedelta.yorku.dev/graph/?dept=eecs_math" target="_blank" rel="noopener">Full CourseDelta tree</a></div></div>
 <div class="layout roadmap">
  <section class="panel">
   <div class="toolbar"><input v-model="text" placeholder="Search the course map" aria-label="Search the course map"><select class="select" aria-label="Filter by status" v-model="filter"><option v-for="s in ['All courses','Completed','Unlocked','Locked','Review']" :key="s">{{s}}</option></select></div>
   <div v-if="!shown.length" class="empty">No matching courses in this roadmap.</div>
   <button v-for="c in shown" :key="c.code" @click="focus=c.code" class="maprow" :class="{chosen:selected===c}"><b>{{c.code}}</b><span>{{c.title}}</span><small :class="c.status">{{c.status}}</small></button>
  </section>
  <aside v-if="selected"><section class="panel side">
   <div class="sidehead"><Network class="purple"/><h2>{{selected.code}}</h2><small :class="selected.status">{{selected.status}}</small></div>
   <p>{{selected.title}} · {{selected.credits}} credits</p>
   <h3>Prerequisites</h3>
   <div v-if="!selected.groups.length&&!selected.note&&!selected.gpa"><p>No prerequisites listed.</p></div>
   <div class="branch" v-for="g in selected.groups" :key="g.items.join()">
    <component :is="g.done?CheckCircle2:LockKeyhole" :size="17" :class="{good:g.done}"/>
    <div><template v-for="(code,i) in g.items" :key="code">{{i?' or ':''}}<button v-if="map.some(m=>m.code===code)" class="link" :class="{good:passed.has(code)}" @click="follow(code)">{{code}}</button><span v-else :class="{good:passed.has(code)}">{{code}}</span></template></div>
   </div>
   <div class="branch" v-if="selected.gpa"><component :is="selected.gpaMet?CheckCircle2:LockKeyhole" :size="17" :class="{good:selected.gpaMet}"/><span>EECS GPA of 4.50 or higher<br>Recorded {{stats.eecs.value?.toFixed(2)??'—'}}</span></div>
   <p v-if="selected.note">{{selected.note}}</p>
   <h3>Used by</h3><div class="related"><button v-for="c in courses.filter(c=>c.needs.flat().includes(selected.code))" class="link" @click="follow(c.code)" :key="c.code">{{c.code}}</button><span v-if="!courses.some(c=>c.needs.flat().includes(selected.code))">No further links in this map.</span></div>
   <button class="btn primary wide" @click="$emit('add',selected.code)"><Plus/>Add {{selected.code}}</button>
  </section></aside>
 </div>
</template>
