const assert=require('node:assert/strict');
const {PsstGame}=require('./game.js');
function fresh(){const g=new PsstGame(()=>.3);g.actors=[];g.next=99;return g}
function advance(g,n){for(let i=0;i<n;i++)g.step(.1)}
let g=fresh();assert.equal(g.sell(),false);g.spawn('buyer',1,440);assert.equal(g.sell(),true);advance(g,19);assert.equal(g.score,0);advance(g,1);assert.equal(g.score,100);assert.equal(g.sell(),false);
g=fresh();g.spawn('buyer',1,440);g.sell();g.spawn('walker',1,480);advance(g,1);assert.equal(g.state,'alert');assert.equal(g.score,0);assert.equal(g.run(),true);advance(g,14);assert.equal(g.state,'play');assert.equal(g.corner,2);
g=fresh();g.spawn('buyer',1,440);g.sell();g.spawn('cop',1,480);advance(g,1);advance(g,19);assert.equal(g.state,'busted');g.reset();assert.equal(g.score,0);assert.equal(g.state,'play');
g=fresh();g.spawn('buyer',1,440);g.sell();g.sell();assert.equal(g.trade,null);assert.equal(g.score,0);
let seed=123456;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
let ticks=0;for(let i=0;i<100;i++){g=new PsstGame(rand);for(let j=0;j<600;j++){if(rand()<.025)g.sell();if(rand()<.05)g.run();g.step(.1);assert.ok(g.actors.length<50);assert.ok(Number.isFinite(g.score));ticks++;if(g.state==='busted')break}}
console.log('PASS: state transitions and '+ticks+' seeded simulation ticks');
