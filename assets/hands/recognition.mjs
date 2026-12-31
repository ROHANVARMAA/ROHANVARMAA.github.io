function fingers(p){
 const sub=(i,j)=>['x','y','z'].map(k=>p[i][k]-p[j][k])
 const d=(i,j)=>Math.hypot(...sub(i,j))
 function straight(a,b,c){
  const u=sub(a,b),v=sub(c,b)
  return u.reduce((s,x,i)=>s+x*v[i],0)<-.707*d(a,b)*d(c,b)
 }
 const w=d(5,17)
 return [straight(2,3,4)&&d(4,17)>1.12*w&&d(4,5)>.55*w,
 ...[5,9,13,17].map(i=>straight(i,i+1,i+3)&&d(i+3,0)>d(i+1,0))]
}
export {fingers}

// One action per hold. Require release even if the hand changes pose.
export function makeGate(){
 let last=0, since=0, locked=false
 return (value,time)=>{
  if(value!==last){last=value;since=time}
  const age=time-since
  if(!value && age>=300)locked=false
  const fire=Boolean(value && !locked && age>=650)
  if(fire)locked=true
  return {fire,locked,progress:locked?1:value?Math.min(1,age/650):0}
 }
}
