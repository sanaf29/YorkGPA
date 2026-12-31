import type {Data,Course} from './gpa.ts'
import {defaults} from './gpa.ts'
import map from './roadmap.json'
export const catalog=[...map,...[
 ['ECON 1000','Introduction to Microeconomics',3],['ECON 1010','Introduction to Macroeconomics',3],['PSYC 1010','Introduction to Psychology',6],['MATH 1021','Linear Algebra I',3],['EECS 2011','Fundamentals of Data Structures',3],['EN 1001','An Introduction to Literary Study',3]
].map(([code,title,credits])=>({code:String(code),title:String(title),credits:Number(credits)}))]
// Fictional demo, kept separate from a blank transcript.
export function initial(sample=true):Data{
  const rows:Course[]=[]
  if(sample){
    const terms:Record<string,string[]>={
      'Fall 2026':['EECS 3101 A','EECS 3311 B+','MATH 2030 A+','EECS 3421 A','ECON 1010 B+'],
      'Summer 2026':['EECS 2101 B','EECS 2031 B+','EECS 2001 A'],
      'Winter 2026':['EECS 2030 A','EECS 2021 B+','MATH 1090 A','MATH 1310 B+'],
      'Fall 2025':['EECS 1022 B+','MATH 1300 B','PSYC 1010 B'],
      'Summer 2025':['EECS 1019 B+','ECON 1000 A'],
      'Winter 2025':['EECS 1015 B','MATH 1025 C+']
    }
    for(const [term,items] of Object.entries(terms)) for(const item of items){
      const code=item.slice(0,item.lastIndexOf(' ')),grade=item.split(' ')[2]
      const {title,credits}=catalog.find(c=>c.code===code)!
      rows.push({id:String(rows.length),term,code,title,grade,credits,major:null})
    }
  }
  return {version:1,rows,plan:null,prefs:{...defaults},sample}
}
