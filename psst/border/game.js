(function(root){
'use strict';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
class BorderGame{
 constructor(rng=Math.random){this.rng=rng;this.reset()}
 reset(){this.p={x:480,y:260,hp:5,pack:0,cd:0,shield:0};this.state='play';this.elapsed=0;this.enemies=[];this.packets=[];this.fx=[];this.round=1;this.capacity=12;this.crossings=0;this.side=0;this.spawnClock=0;
 for(let side of [-1,1])for(let i=0;i<5;i++){this.spawn(side,i);this.packets.push({x:side===-1?90+i%2*145:870-i%2*145,y:95+i*89,side});}
 }
 spawn(side,i=0){const x=side===-1?100+this.rng()*240:620+this.rng()*240,y=80+this.rng()*360;this.enemies.push({x,y,side,hx:x,hy:y,cd:0,stun:0,alert:false,phase:this.rng()*6,style:i%3,skin:Math.floor(this.rng()*12)})}
 effect(x,y,text){this.fx.push({x,y,text,t:.65})}
 move(o,dx,dy,s,dt){let d=Math.hypot(dx,dy);if(d>.01){o.x=clamp(o.x+dx/d*s*dt,24,936);o.y=clamp(o.y+dy/d*s*dt,45,496)}}
 bump(){if(this.state!=='play'||this.p.cd>0)return false;this.p.cd=.65;let hit=false;for(const e of this.enemies){if(e.stun<=0&&dist(e,this.p)<50){e.stun=3.2;e.alert=false;hit=true;this.effect(e.x,e.y-20,'BONK!');this.packets.push({x:clamp(e.x+22,28,930),y:clamp(e.y+10,50,490),side:e.side})}}if(!hit)this.effect(this.p.x,this.p.y-22,'WHOOSH');return hit}
 step(dt,dx=0,dy=0,attack=false){if(this.state!=='play')return;dt=clamp(dt,0,.05);this.elapsed+=dt;let p=this.p;p.cd=Math.max(0,p.cd-dt);p.shield=Math.max(0,p.shield-dt);this.move(p,dx,dy,190,dt);let side=p.x<450?-1:p.x>510?1:0;if(side){if(this.side&&side!==this.side)this.crossings++;this.side=side}if(attack)this.bump();
 for(const e of this.enemies){e.cd=Math.max(0,e.cd-dt);if(e.stun>0){e.stun=Math.max(0,e.stun-dt);continue}
 let rival=null,best=135;for(const other of this.enemies){if(other.side===e.side||other.stun>0)continue;let d=dist(e,other);if(d<best){best=d;rival=other}}
 if(rival){e.alert=false;if(best>26)this.move(e,rival.x-e.x,rival.y-e.y,112,dt);else if(e.cd===0){e.cd=.75;rival.stun=2.6;rival.alert=false;this.effect(rival.x,rival.y-15,'POW!')}continue}
 if(dist(e,p)<125)e.alert=true;
 if(e.alert){let d=dist(e,p);if(d>24)this.move(e,p.x-e.x,p.y-e.y,105,dt);else if(e.cd===0&&p.shield===0){p.hp--;p.shield=1.2;e.cd=.8;this.effect(p.x,p.y-20,'OUCH!');if(p.hp<=0){this.state='lost';return}}}
 else {let tx=e.hx+Math.sin(this.elapsed*.7+e.phase)*40,ty=e.hy+Math.cos(this.elapsed*.65+e.phase)*36;if(Math.hypot(tx-e.x,ty-e.y)>4)this.move(e,tx-e.x,ty-e.y,55,dt)}
 }
 this.packets=this.packets.filter(a=>{if(p.pack<this.capacity&&dist(p,a)<23){p.pack++;this.effect(a.x,a.y-12,'+1');return false}return true});
 if(p.pack>=this.capacity){this.state='won';return}
 this.fx=this.fx.filter(f=>(f.t-=dt)>0);
 }
}
root.BorderGame=BorderGame
})(typeof module==='object'&&module.exports?module.exports:globalThis);