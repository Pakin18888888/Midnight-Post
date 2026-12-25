export function garden({c,actor,ink,curve,a,z,t,line,dot,glow,path}) {
 const arrive=curve((a-.17)/.19), clear=curve((a-.36)/.44),walk=curve((a-.8)/.2)
 c.save()
 c.scale(1-.23*z,1-.23*z)
 glow(53,-65,140*clear+1,'#ffc475aa')
 dot(53,-65,27*clear,'#fff1bd')
 for(let i=0;i<72*(1-clear);i++){
 const x=i*67%345-170,y=(i*41+t*142)%215-108
 line([[x,y],[x-3,y+9]],'#b9e4ff88',1)
 }
 c.save()
 c.translate(-130*walk,0)
 c.globalAlpha*=1-walk
 for(const y of [12,22,39])line([[-62,y],[68,y]],ink,7)
 for(const x of [-51,54])line([[x,10],[x,67]],ink,4)
 c.restore()
 const x=-159+136*arrive+42*walk
 actor(x,67,false,Math.sin(arrive*Math.PI)+Math.sin(walk*Math.PI),arrive,0,arrive*(1-walk))
 actor(24+43*walk,67,true,Math.sin(walk*Math.PI),1,0,1-walk)
 c.save()
 c.translate(x+19,-53)
 c.scale(1-clear,1-clear)
 line([[0,0],[0,79]],ink,3)
 path('M-63 7Q-52 -31 0 -31Q51 -31 63 7Q44 -2 30 7Q10 -2 0 7Q-17 -2 -32 7Q-47 -2 -63 7','#ffc384')
 path('M-30 6Q-25 -24 0 -31Q26 -22 30 6Q12 -2 0 7Q-16 -1 -30 6','#ff8d92')
 c.restore()
 for(let i=0;i<46;i++){
 const x=i*73%420-210,y=71+i*17%48,h=(12+10*Math.sin(i))*curve(clear+walk+z-i/21)
 if(!h)continue
 line([[x,y],[x+2,y-h]],'#85bda1',2)
 for(let j=0;j<5;j++)dot(x+2+3*Math.cos(j*1.257),y-h+3*Math.sin(j*1.257),2.6,i%2?'#ffd39e':'#ffc6e9')
 }
 c.restore()
}

export function accents({c,motif,frame:f,z,t,curve,actor,ink,star,line,dot,glow,path}){
 c.save()
 c.textAlign='center'
 c.font='bold 14px sans-serif'
 c.fillStyle='#fff1b7'
 if(motif==='project'){
 if(f<1.6){
 if(f>.68){
 const x=158-68*curve((f-.68)/.32)
 actor(x,48,false,0,1,1)
 c.fillStyle='#ffc86c'
 c.fillRect(x-36,10,24,24)
 line([[x-32,10],[x-24,0],[x-16,10]],'#ffc86c',3)
 dot(x-24,21,4,ink)
 c.fillStyle='#fff1b7'
 }
 const minute=Math.floor(1320+f*600)%1440
 c.fillText([Math.floor(minute/60),minute%60].map(n=>String(n).padStart(2,'0')).join(':'),0,-83)
 }else if(f<3.5){
 actor(-120,55,false,0,1)
 actor(120,55,true,0,1)
 }else if(f<4.6){
 glow(0,-83,38,'#ffca46cc')
 dot(0,-87,11,'#fff5a1')
 line([[-4,-73],[4,-73]],ink,4)
 for(let i=-2;i<=2;i++)star(i*21,-102+4*i*i,4+Math.sin(t*4+i)*2)
 }else if(f<5.6){
 c.font='900 29px sans-serif'
 c.fillText('THESIS',0,-78)
 }else{
 for(const side of [-1,1]){
 c.save()
 c.translate(side*(112-47*z),55)
 actor(0,0,side>0,0,1,1)
 if(side>0){line([[-20,-42],[-15,-55]],ink,3);dot(-15,-56,5,'#ffe48f')}
 c.translate(0,-81-50*(1-z))
 c.globalAlpha*=z
 path('M-23 0L0 -9L23 0L0 8Z',ink)
 line([[19,1],[19,16]],'#ffcc66',2)
 c.restore()
 }
 }
 }else if(motif==='lobby'){
 if(f<1.5)c.fillText(f<.5?'HIGH SCHOOL':'UNIVERSITY',0,-114)
 if(f>1.5&&f<2.6){
 c.rotate(-.17)
 const s=1+.5*Math.max(0,2-f)
 c.scale(s,s)
 c.fillStyle='#ba2544'
 c.fillRect(-94,-27,188,54)
 c.strokeStyle='#fff2dc'
 c.strokeRect(-90,-23,180,46)
 c.fillStyle='white'
 c.font='bold 20px sans-serif'
 c.fillText('ตัวบิดอันดับ 1',0,7)
 }
 if(f>=2.6&&f<4.5)for(const side of [-1,1])dot(side*94,67,6,f>=4||side*Math.sin(t*3)>0?'#78ffab':'#956378')
 }else if(motif==='edit'&&z>.6)c.fillText('RENDER COMPLETE',0,-88)
 else if(motif==='kitchen'&&z>.4){
 c.translate(0,-70+5*Math.sin(t))
 path('M0 9C-28 -8 -6 -21 0 -9C6 -21 28 -8 0 9','#ffb2a1')
 }
 c.restore()
}
