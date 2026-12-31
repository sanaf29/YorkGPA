import test from 'node:test'
import assert from 'node:assert/strict'
import {report,defaults,autoMajor,norm,key,target,parseData} from '../src/gpa.ts'
import type {Course} from '../src/gpa.ts'
const course=(code='EECS 2021',grade='A',credits=4,term='Winter 2025',major:boolean|null=null):Course=>({code,credits,grade,term,major,id:code+term,title:''})
const calc=(...rows:Course[])=>report(rows,defaults)
test('Empty differs from failed. Unequal credits, E and F affect GPA.',()=>{
 assert.equal(calc().overall.value,null);assert.equal(calc(course('EECS 2021','F')).overall.value,0)
 const r=calc(course(),course('MATH 1090','E',3),course('ECON 1010','F',3))
 assert.equal(r.overall.value,3.5);assert.equal(r.earned,4);assert.equal(r.major.value,8)
})
test('Pending and withdrawn repeats keep the old grade. A lower final replaces it even out of order.',()=>{
 const attempt=(g:string)=>course('EECS 2021',g,4,'Summer 2026')
 for(const g of ['','W'])assert.equal(calc(attempt(g),course()).major.value,8)
 const r=calc(attempt('D'),course());assert.equal(r.major.value,2);assert.equal(r.overall.credits,4);assert.equal(r.byTerm.length,1)
})
test('Pass, transfer, excluded and ungraded courses',()=>{
 const r=calc(...['P','U','TR','EX','W',''].map((g,i)=>course('TEST 100'+i,g)))
 assert.equal(r.overall.value,null);assert.equal(r.earned,8)
})
test('EECS defaults, aliases, manual overrides',()=>{
 assert.equal(norm('le/eecs2031'),'EECS 2031');assert.equal(key('SC/MATH 1019'),'EECS 1019')
 assert.equal(autoMajor('EECS 1516','EECS'),false);assert.equal(autoMajor('MATH 1028','EECS'),true)
 assert.equal(calc(course('EECS 2030','A',3,'Winter 2026',false),course('PSYC 1010','C',6,'Fall 2025',true)).major.value,4)
})
test('Recent window weights an incomplete term proportionally',()=>{
 const r=report([course('TEST 1001','A',3),course('TEST 1002','B',3),course('TEST 1003','A+',3,'Fall 2025')],{...defaults,window:4})
 assert.equal(r.recent.value,8.5);assert.equal(r.recent.credits,4)
})
test('Targets use unrounded quality points and include the exact upper bound',()=>{
 const q={quality:6*30,credits:30}
 assert.equal(target(q,7.5,30).need,9);assert.equal(target(q,7.5,30).possible,true);assert.equal(target(q,7.51,30).possible,false)
 assert.equal(target(q,5,0).possible,true);assert.equal(target(q,7,0).possible,false)
 assert.equal(target({quality:6.17*75,credits:75},7,45).best?.toFixed(2),'7.23')
})
test('Reject corrupt backups and ambiguous repeats',()=>{
 const serialize=(rows:Course[])=>JSON.stringify({version:1,rows,plan:null,prefs:defaults,sample:false})
 assert.equal(parseData(serialize([course()])).rows.length,1)
 for(const bad of [[course(),course()],[course('TEST 1000','Z')],[course('TEST 1000','A',-4)]])assert.throws(()=>parseData(serialize(bad)))
})
test('Non-letter records never erase a prior calculated grade',()=>{
 for(const g of ['P','U','TR','EX']){
  const r=calc(course(),course('EECS 2021',g,4,'Fall 2025'))
  assert.equal(r.overall.value,8)
  assert.ok(r.earned<=4)
 }
})
test('Cross-listings count once and a retake changes the term breakdown',()=>{
 const r=calc(course('MATH 1019','A',3),course('EECS 1019','B',3,'Winter 2026'))
 assert.equal(r.major.value,6);assert.equal(r.earned,3);assert.equal(r.byTerm[0].term,'Winter 2026')
})
