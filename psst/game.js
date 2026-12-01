(function(root){
class Game{
constructor(r=Math.random){this.r=r;this.reset()}
reset(){Object.assign(this,{state:'play',score:0,corner:1,actors:[],next:.5,trade:null,clock:0,msg:'',msgTime:0});this.spawn('buyer',1,320)}
spawn(kind,dir,x){let a={kind,dir,x:x??(dir===1?-35:995),speed:65+this.r()*35+Math.min(40,this.score/200+this.corner*3),phase:this.r()*7,style:Math.floor(this.r()*5),skin:Math.floor(this.r()*12),wait:0,done:false};this.actors.push(a);return a}
say(m){this.msg=m;this.msgTime=1.5}
buyer(){return this.actors.filter(a=>a.kind==='buyer'&&!a.done&&Math.abs(a.x-480)<85).sort((a,b)=>Math.abs(a.x-480)-Math.abs(b.x-480))[0]}
sell(){if(this.state!=='play')return false;if(this.trade){this.trade.a.done=true;this.trade=null;this.say('Never mind!');return true}let a=this.buyer();if(!a){this.say('No customer nearby');return false}this.trade={a,t:0};this.say('Psst!');return true}
run(){if(this.state!=='alert')return false;this.state='run';this.clock=0;return true}
step(dt){dt=Math.min(.1,Math.max(0,dt));this.msgTime=Math.max(0,this.msgTime-dt);
if(this.state==='busted')return;
if(this.state==='run'){this.clock+=dt;if(this.clock>=1.3){this.corner++;this.actors=[];this.next=1;this.spawn('buyer',1,300);this.state='play';this.say('New corner!')}return}
if(this.state==='alert'){this.clock-=dt;if(this.clock<=0)this.state='busted';return}
this.next-=dt;if(this.next<=0){let p=this.r();this.spawn(p<.47?'buyer':p<.85?'walker':'cop',this.r()<.5?1:-1);this.next=Math.max(.7,2.2-this.score/3000-this.corner*.07)+this.r()*.55}
for(let a of this.actors){if(a===this.trade?.a)continue;if(a.kind==='buyer'&&!a.done&&a.wait<3&&Math.abs(a.x-480)<65){a.wait+=dt;continue}a.x+=a.dir*a.speed*dt}
this.actors=this.actors.filter(a=>a.x>-70&&a.x<1030);
if(this.trade){this.trade.t+=dt;let w=this.actors.find(a=>a.kind!=='buyer'&&Math.abs(a.x-480)<65);if(w){this.trade.a.done=true;this.trade=null;this.witness=w;this.state='alert';this.clock=1.8;this.say('UH-OH!');return}if(this.trade.t>=2-1e-8){this.trade.a.done=true;this.trade=null;this.score+=100;this.say('CHA-CHING!')}}
}}
root.PsstGame=Game
})(typeof module==='object'&&module.exports?module.exports:globalThis);