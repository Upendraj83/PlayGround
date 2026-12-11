const colors=['red','green','yellow','blue'], names=['Red','Green','Yellow','Blue'];
const boardEl=document.getElementById('board'), diceEl=document.getElementById('dice'), rollBtn=document.getElementById('rollBtn');
const route=[[6,1],[6,2],[6,3],[6,4],[6,5],[5,6],[4,6],[3,6],[2,6],[1,6],[0,6],[0,7],[0,8],[1,8],[2,8],[3,8],[4,8],[5,8],[6,9],[6,10],[6,11],[6,12],[6,13],[6,14],[7,14],[8,14],[8,13],[8,12],[8,11],[8,10],[8,9],[9,8],[10,8],[11,8],[12,8],[13,8],[14,8],[14,7],[14,6],[13,6],[12,6],[11,6],[10,6],[9,6],[8,5],[8,4],[8,3],[8,2],[8,1],[7,0],[6,0]];
const starts=[0,13,26,39];
const safe=new Set([0,8,13,21,26,34,39,47]);
const homePath=[
 [[7,1],[7,2],[7,3],[7,4],[7,5],[7,6]],
 [[1,7],[2,7],[3,7],[4,7],[5,7],[6,7]],
 [[7,13],[7,12],[7,11],[7,10],[7,9],[7,8]],
 [[13,7],[12,7],[11,7],[10,7],[9,7],[8,7]]
];
const yardSlots=[[2,2],[2,3],[3,2],[3,3],[11,11],[11,12],[12,11],[12,12],[11,2],[11,3],[12,2],[12,3],[2,11],[2,12],[3,11],[3,12]];
let players,turn=0,diceValue=1,rolling=false,awaitMove=false,gameOver=false,consecutiveSix=0;

function createBoard(){
 for(let r=0;r<15;r++)for(let c=0;c<15;c++){const el=document.createElement('div');el.className='cell';el.dataset.r=r;el.dataset.c=c;
  if(r<6&&c<6)el.classList.add('yard','red','redyard');
  else if(r<6&&c>8)el.classList.add('yard','green','greenyard');
  else if(r>8&&c>8)el.classList.add('yard','yellow','yellowyard');
  else if(r>8&&c<6)el.classList.add('yard','blue','blueyard');
  else if(r>=6&&r<=8&&c>=6&&c<=8)el.classList.add('center');
  const routeIndex=route.findIndex(p=>p[0]==r&&p[1]==c);
  if(routeIndex>=0){el.classList.add('track');if(safe.has(routeIndex))el.classList.add('safe');}
  if(r===6&&c>=1&&c<=5)el.className='cell lane red';
  if(c===7&&r>=1&&r<=5)el.className='cell lane green';
  if(r===8&&c>=9&&c<=13)el.className='cell lane yellow';
  if(c===7&&r>=9&&r<=13)el.className='cell lane blue';
  if(routeIndex>=0){const start=starts.indexOf(routeIndex);if(start>=0)el.classList.add('start-'+colors[start]);}
  boardEl.appendChild(el);
 }
}
function reset(){players=[];for(let p=0;p<4;p++)players[p]=Array.from({length:4},()=>-1);turn=0;diceValue=1;rolling=false;awaitMove=false;gameOver=false;consecutiveSix=0;document.getElementById('winModal').classList.add('hidden');diceEl.dataset.value='';log('Red, roll the dice!');render();}
function getCell(r,c){return [...boardEl.children].find(x=>+x.dataset.r===r&&+x.dataset.c===c)}
function log(msg){document.getElementById('log').textContent=msg}
function render(){
 document.queryAll=undefined;
 boardEl.querySelectorAll('.pawn').forEach(e=>e.remove());
 for(let p=0;p<4;p++){
  players[p].forEach((progress,i)=>{
   let coord;
   if(progress===-1){coord=p===0?[2,2+i%2>0?2:0]:p===1?[11,11+i%2>0?1:0]:p===2?[11,2+i%2>0?1:0]:[2,11+i%2>0?1:0];}
   // slot formula per color
   if(progress===-1){const slots=p===0?[[2,2],[2,3],[3,2],[3,3]]:p===1?[[11,11],[11,12],[12,11],[12,12]]:p===2?[[11,2],[11,3],[12,2],[12,3]]:[[2,11],[2,12],[3,11],[3,12]];coord=slots[i]}
   else if(progress>=51&&progress<=56)coord=homePath[p][progress-51];
   else if(progress===57)coord=[[7,7],[7,7],[7,7],[7,7]][p];
   else coord=route[(starts[p]+progress)%52];
   const cell=getCell(coord[0],coord[1]);
   if(cell){const token=document.createElement('button');token.className='pawn '+colors[p];token.type='button';token.dataset.p=p;token.dataset.i=i;token.title=names[p]+' pawn';
    if(awaitMove&&p===turn&&canMove(p,i,diceValue))token.classList.add('movable');
    token.addEventListener('click',()=>{if(awaitMove&&p===turn&&canMove(p,i,diceValue))move(p,i,diceValue)});
    const same=[...cell.querySelectorAll('.pawn')].length;if(same>0){token.style.left=(21+(same%2)*18)+'%';token.style.top=(21+Math.floor(same/2)*18)+'%';token.style.width='48%';token.style.height='48%'}
    cell.appendChild(token);
   }
  });
 }
 document.querySelectorAll('.player').forEach((el,i)=>{el.classList.toggle('active',i===turn&&turn!==null);document.getElementById('score'+i).textContent=players[i].filter(x=>x===57).length+' / 4'});
 document.getElementById('turnDot').className='turn-dot '+colors[turn];document.getElementById('turnName').textContent=names[turn];diceEl.dataset.value=diceValue;
 rollBtn.disabled=rolling||awaitMove||gameOver||(turn!==0&&awaitMove===false);
 rollBtn.textContent=turn===0?'ROLL DICE':'CPU TURN';
}
function canMove(p,i,value){const prog=players[p][i];if(prog===-1)return value===6;if(prog===57)return false;return prog+value<=57}
function rollDice(){if(rolling||awaitMove||gameOver||turn!==0)return; rolling=true;rollBtn.disabled=true;diceEl.classList.add('rolling');let n=0;const anim=setInterval(()=>{diceValue=Math.ceil(Math.random()*6);diceEl.dataset.value=diceValue;n++;if(n>9){clearInterval(anim);diceEl.classList.remove('rolling');rolling=false;finishRoll(diceValue)}},70)}
function finishRoll(value){diceValue=value;const moves=[];players[turn].forEach((_,i)=>{if(canMove(turn,i,value))moves.push(i)});if(moves.length===0){log(names[turn]+' rolled '+value+' — no move');consecutiveSix=value===6?consecutiveSix+1:0;if(value===6&&consecutiveSix<3){setTimeout(cpuOrContinue,850)}else{consecutiveSix=0;setTimeout(nextTurn,850)}return}
 if(turn===0){awaitMove=true;log('Rolled '+value+'. Choose a glowing pawn.');render()}else{awaitMove=true;render();setTimeout(()=>{const choice=moves[Math.floor(Math.random()*moves.length)];move(turn,choice,value)},700)}
}
function move(p,i,value){awaitMove=false;const prog=players[p][i];let capture=false;if(prog===-1){players[p][i]=0;if(value===6)log(names[p]+' enters the track!')}else{players[p][i]=Math.min(57,prog+value);log(names[p]+' moves '+value+' space'+(value===1?'':'s'))}
 const newProg=players[p][i];if(newProg<51){const idx=(starts[p]+newProg)%52;if(!safe.has(idx)){for(let op=0;op<4;op++){if(op===p)continue;for(let oi=0;oi<4;oi++){const q=players[op][oi];if(q>=0&&q<51&&((starts[op]+q)%52)==idx){players[op][oi]=-1;capture=true}}}}}render();if(capture)log(names[p]+' captured a pawn!');
 if(players[p].every(x=>x===57)){gameOver=true;document.getElementById('winText').textContent=names[p]+' wins!';document.getElementById('winModal').classList.remove('hidden');return}
 if(value===6&&consecutiveSix<3){consecutiveSix=value===6?consecutiveSix+1:1;setTimeout(()=>{turn===0?log('Red rolled a six — roll again!'):null;render();cpuOrContinue()},850)}else{consecutiveSix=0;setTimeout(nextTurn,850)}
}
function nextTurn(){turn=(turn+1)%4;render();cpuOrContinue()}
function cpuOrContinue(){if(gameOver)return;if(turn===0){log('Red, roll the dice!');rolling=false;awaitMove=false;render();return}rolling=true;awaitMove=false;rollBtn.disabled=true;diceEl.classList.add('rolling');let n=0;const anim=setInterval(()=>{diceValue=Math.ceil(Math.random()*6);diceEl.dataset.value=diceValue;n++;if(n>8){clearInterval(anim);diceEl.classList.remove('rolling');rolling=false;finishRoll(diceValue)}},55)}
rollBtn.addEventListener('click',()=>turn===0&&rollDice());document.getElementById('restartBtn').addEventListener('click',reset);document.getElementById('soundBtn').addEventListener('click',e=>{e.currentTarget.textContent=e.currentTarget.textContent==='♪'?'×':'♪'});
createBoard();reset();