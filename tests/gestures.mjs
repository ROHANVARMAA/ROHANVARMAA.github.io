import assert from 'node:assert/strict'
import {makeGate,fingers} from '../assets/hands/recognition.mjs'

for(const rate of [5,10,18]){
 for(let n=1;n<=5;n++){
  let time=0,actions=[]
  const gate=makeGate()
  function hold(number,seconds){
    for(let j=0;j<rate*seconds;j++){
      const result=gate(number,time)
      time+=1000/rate
      if(result.fire)actions.push(result.count)
    }
  }
  hold(n,.25)
  hold(n===1?2:1,.05)
  assert.deepEqual(actions,[])
  hold(n,2)
  hold(0,.05)
  hold(n,2)
  assert.deepEqual(actions,[n])
  hold(0,1)
  hold(n,2)
  assert.deepEqual(actions,[n,n])
 }
}
const hand=Array.from({length:21},()=>({x:0,y:0,z:0}))
for(const i of [5,9,13,17]){
 for(let j=0;j<4;j++) hand[i+j]={x:(i-5)/4-1.5,y:4+j,z:0}
}
hand[2]={x:-2,y:2,z:0}
hand[3]={x:-1.5,y:3,z:0}
hand[4]={x:-1,y:4,z:0}
for(const flip of [1,-1]){
 for(let angle=0;angle<6;angle+=.2){
  const c=Math.cos(angle),s=Math.sin(angle)
  const turn=({x,y,z})=>({x:flip*(x*c-y*s),y:x*s+y*c,z})
  assert.equal(fingers(hand.map(turn)).filter(Boolean).length,4)
  const open=[...hand]
  open[3]={x:-3,y:2,z:0}
  open[4]={x:-4,y:2,z:0}
  assert.equal(fingers(open.map(turn)).filter(Boolean).length,5)
 }
}
console.log('Pose rotation, mirroring and command timing passed')
