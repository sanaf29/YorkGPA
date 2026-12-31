<script setup lang="ts">
import {computed,ref} from 'vue'
import {GraduationCap,BookOpen,Info} from 'lucide-vue-next'
import {report} from './gpa.ts'
const props=defineProps<{stats:ReturnType<typeof report>}>()
defineEmits(['info'])
const cards=computed(()=>[
 {title:'Cumulative GPA',icon:GraduationCap,stat:props.stats.overall,color:'var(--red)'},
 {title:'Major GPA',icon:BookOpen,stat:props.stats.major,color:'var(--purple)'}])
const term=ref('')
const all=computed(()=>props.stats.byTerm)
const selected=computed(()=>all.value.find(t=>t.term===term.value)||all.value.at(-1))
const series=computed(()=>{
 const i=all.value.indexOf(selected.value!)
 const rows=all.value.slice(Math.max(0,i-5),i+1)
 const lo=Math.min(...rows.map(v=>v.value!))-.55,hi=Math.max(...rows.map(v=>v.value!))+.35
 return rows.map((row,i)=>({...row,x:rows.length===1?68:6+i*124/(rows.length-1),y:6+62*(hi-row.value!)/(hi-lo)}))
})
const line=computed(()=>series.value.map((p,i)=> (i?'L':'M')+p.x+' '+p.y).join(' '))
</script>
<template>
<section class="overview" aria-label="GPA summary">
 <article v-for="card in cards" class="panel metric" :style="{'--accent':card.color}" :key="card.title">
  <div><button class="metric-label" @click="$emit('info')">{{card.title}} <Info :size="15"/></button>
   <div class="number">{{card.stat.value?.toFixed(2)??'—'}}<span> / 9.00</span></div>
   <div class="small">{{card.stat.credits}} graded credits</div>
  </div>
  <div class="gauge" aria-hidden="true">
   <svg viewBox="0 0 120 112">
    <g fill="none" stroke-width="10" stroke-linecap="round" transform="rotate(140 60 60)">
      <circle cx="60" cy="60" r="51" pathLength="360" stroke="#edeef3" stroke-dasharray="260 360"/>
      <circle v-if="card.stat.value" cx="60" cy="60" r="51" pathLength="360" stroke="currentColor" :stroke-dasharray="(card.stat.value/9)*260+' 360'"/>
    </g>
    <g stroke="#c6c9d3" stroke-width="1.3">
     <path v-for="i in 28" :key="i" :d="'M60 19V'+(i%3===1?24:22)" :transform="'rotate('+(-130+(i-1)*260/27)+' 60 60)'"/>
    </g>
   </svg>
   <component :is="card.icon" class="gauge-icon" :stroke-width="1.85"/>
  </div>
 </article>
 <article class="panel metric trend">
  <div><div class="metric-label">Term GPA</div>
   <div class="number">{{selected?.value?.toFixed(2)??'—'}}<span> / 9.00</span></div>
   <select v-if="selected" class="termselect" aria-label="Term for GPA" :value="selected.term" @change="term=($event.target as HTMLSelectElement).value">
    <option v-for="t in [...all].reverse()" :key="t.term">{{t.term}}</option>
   </select><span v-else class="small">No graded terms</span>
  </div>
  <svg class="chart" viewBox="0 0 136 80" role="img" aria-label="Recent term GPA trend">
   <defs><linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#169d88" stop-opacity=".24"/><stop offset="100%" stop-color="#169d88" stop-opacity="0"/></linearGradient></defs>
   <path v-for="y in [12,39,66]" :key="y" :d="'M3 '+y+'h130'" stroke="#e5e9ed" stroke-dasharray="4 4"/>
   <template v-if="series.length">
   <path v-if="series.length>1" :d="line+' L130 79 L6 79 Z'" fill="url(#fade)"/>
   <path :d="line" fill="none" stroke="#009878" stroke-width="2.6" stroke-linejoin="round"/>
   <circle v-for="(point,i) in series" :key="point.term" :cx="point.x" :cy="point.y" :r="i===series.length-1?4:3" :stroke="i===series.length-1?'white':'#009878'" :fill="i===series.length-1?'#009878':'white'" stroke-width="2"><title>{{point.term}} · {{point.value?.toFixed(2)}}</title></circle>
   </template>
  </svg>
 </article>
</section>
</template>
