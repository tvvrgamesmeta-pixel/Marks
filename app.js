const APP_VERSION="1.0.8",ACTIVE_GAME_KEY="marks-active-game",DISCONNECT_GRACE_MS=10000;
const SUPABASE_URL="https://ryclinqjfjtrxgmdrpxs.supabase.co",SUPABASE_ANON_KEY="sb_publishable_SPNzx-S3-_iwW-YlHSHf2w_yQllr64R";
const ready=true;
const sb=ready&&window.supabase?window.supabase.createClient(SUPABASE_URL,SUPABASE_ANON_KEY,{global:{headers:{"x-marks-version":APP_VERSION}}}):null;
const $=id=>document.getElementById(id),symbols={crown:"crown",strider:"strider",weaver:"weaver",spark:"spark",guardian:"guardian",bulwark:"bulwark"},ranks=[["Starter",0],["Challenger",100],["Expert",500],["Master",1500],["Godmaster",5000]];
const S={board:[],selected:null,legal:[],turn:"red",mode:"bot",level:1,matchId:null,color:"red",moves:[],over:false,winReason:null,didWin:false,xp:0,user:null,channel:null,auth:"signin",username:"",boardTheme:"classic",lastMove:null,backgroundAt:null,clock:{red:600000,blue:600000,lastTick:Date.now()}};
const other=c=>c==="red"?"blue":"red",inside=(r,c)=>r>=0&&r<S.boardSize&&c>=0&&c<S.boardSize;
function initial(){const b=Array.from({length:9},()=>Array(9).fill(null)),back=["spark","weaver","strider","guardian","crown","guardian","strider","weaver","spark"],front=["strider","weaver","spark","guardian","guardian","spark","weaver"];for(let c=0;c<9;c++){b[0][c]={type:back[c],color:"blue"};b[8][c]={type:back[c],color:"red"};b[2][c]={type:"bulwark",color:"blue"};b[6][c]={type:"bulwark",color:"red"};}for(let c=0;c<7;c++){b[1][c+1]={type:front[c],color:"blue"};b[7][c+1]={type:front[c],color:"red"};}return b;}
function legal(b,r,c){const p=b[r]?.[c],out=[];if(!p)return out;const add=(rr,cc)=>{if(!inside(rr,cc)||b[rr][cc]?.color===p.color)return false;const target=b[rr][cc];out.push([rr,cc]);return !target;};if(p.type==="crown"||p.type==="guardian"){for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)if(x||y)add(r+x,c+y);}if(p.type==="strider"){for(const [x,y] of [[1,0],[-1,0],[0,1],[0,-1]])for(let n=1;n<=2;n++)if(!add(r+x*n,c+y*n))break;}if(p.type==="weaver"){for(const [x,y] of [[2,2],[2,-2],[-2,2],[-2,-2]])add(r+x,c+y);}if(p.type==="spark"){for(const [x,y] of [[1,2],[1,-2],[-1,2],[-1,-2],[2,1],[2,-1],[-2,1],[-2,-1]])add(r+x,c+y);}if(p.type==="bulwark"){const dir=p.color==="red"?-1:1,start=p.color==="red"?6:2,one=r+dir;if(inside(one,c)&&!b[one][c]){out.push([one,c]);const two=r+2*dir;if(r===start&&inside(two,c)&&!b[two][c])out.push([two,c]);}for(const dc of [-1,1]){const rr=r+dir,cc=c+dc;if(inside(rr,cc)&&b[rr][cc]&&b[rr][cc].color!==p.color&&b[rr][cc].type==="bulwark")add(rr,cc);}}return out;}
function allMoves(b,color){const a=[];for(let r=0;r<b.length;r++)for(let c=0;c<b[r].length;c++)if(b[r][c]?.color===color)legal(b,r,c).forEach(to=>a.push({from:[r,c],to}));return a;}
function playOn(b,from,to,promotion=null){const n=b.map(row=>row.map(p=>p?{...p}:null)),piece={...n[from[0]][from[1]]},captured=n[to[0]][to[1]];if(promotion)piece.type=promotion;n[to[0]][to[1]]=piece;n[from[0]][from[1]]=null;return {board:n,captured,piece};}
function evaluateWin(b,color,captured){
 if(captured?.type==="crown")return "Crown Capture";
 const enemy=other(color),flat=b.flat(),enemyBulwarks=flat.filter(q=>q?.color===enemy&&q.type==="bulwark").length,enemyGuardians=flat.filter(q=>q?.color===enemy&&q.type==="guardian").length;
 if(enemyBulwarks===0&&enemyGuardians===0)return "Bulwark Break";
 const corners=[[0,0],[0,8],[8,0],[8,8]];
 if(corners.every(([r,c])=>b[r][c]?.color===color))return "Corner Control";
 const edge=color==="red"?0:8;
 if(b[edge].filter(q=>q?.color===color&&q.type==="bulwark").length>=4)return "Breakthrough";
 if(flat.filter(q=>q?.color===enemy).length<=3)return "Material Supremacy";
 const crown=(()=>{for(let r=0;r<9;r++)for(let c=0;c<9;c++)if(b[r][c]?.color===enemy&&b[r][c]?.type==="crown")return [r,c];return null;})();
 if(crown){const [r,c]=crown,adj=[[r-1,c],[r+1,c],[r,c-1],[r,c+1]].filter(([rr,cc])=>rr>=0&&rr<9&&cc>=0&&cc<9);if(adj.length===3&&adj.every(([rr,cc])=>b[rr][cc]?.color===color))return "Crown's Circle";}
 return null;
}
function render(){
 const root=$("board");root.style.setProperty("--board-size",S.boardSize);
 const files=$("board-files"),ranks=$("board-ranks"),flipped=S.color==="blue",size=S.boardSize;
 if(files&&ranks){
  files.replaceChildren();ranks.replaceChildren();
  for(let display=0;display<size;display++){
   const file=document.createElement("span"),rank=document.createElement("span");
   const source=flipped?size-1-display:display;
   file.textContent=String.fromCharCode(65+source);
   rank.textContent=String(flipped?display+1:size-display);
   files.append(file);ranks.append(rank);
  }
 }
 root.innerHTML="";
 for(let displayRow=0;displayRow<size;displayRow++)for(let displayCol=0;displayCol<size;displayCol++){
  const r=flipped?size-1-displayRow:displayRow,c=flipped?size-1-displayCol:displayCol;
  const p=S.board[r]?.[c]||null,el=document.createElement("button");
  el.className="cell "+((r+c)%2?"dark":"light");el.type="button";el.setAttribute("role","gridcell");
  if(S.selected&&S.selected[0]===r&&S.selected[1]===c)el.classList.add("selected");
  if(S.legal.some(q=>q[0]===r&&q[1]===c))el.classList.add(p?"capture":"legal");
  if(S.lastMove&&S.lastMove[0]===r&&S.lastMove[1]===c)el.classList.add("last-move");
  if(p){
   const span=document.createElement("img"),arriving=S.lastMoveFrom&&S.lastMove&&S.lastMove[0]===r&&S.lastMove[1]===c;
   span.className="piece-svg "+(p.color==="red"?"red-side":"blue-side")+(arriving?" piece-arrive":"");
   if(arriving){
    const cellSize=root.clientWidth/size;
    const fromDisplayRow=flipped?size-1-S.lastMoveFrom[0]:S.lastMoveFrom[0];
    const fromDisplayCol=flipped?size-1-S.lastMoveFrom[1]:S.lastMoveFrom[1];
    span.style.setProperty("--move-x",(fromDisplayCol-displayCol)*cellSize+"px");
    span.style.setProperty("--move-y",(fromDisplayRow-displayRow)*cellSize+"px");
   }
   span.src="./assets/pieces/"+p.color+"/"+symbols[p.type]+".svg";span.alt=p.type+" "+p.color;el.append(span);
  }
  el.addEventListener("click",()=>clickCell(r,c));root.append(el);
 }
 root.dataset.bottomColor=S.color;
 S.lastMoveFrom=null;
}
function formatClock(ms){const seconds=Math.max(0,Math.ceil(ms/1000));return Math.floor(seconds/60)+":"+String(seconds%60).padStart(2,"0");}
function renderClock(){const enabled=S.mode==="bot";for(const id of ["red-clock","blue-clock"]){const el=$(id);if(!el)continue;el.closest(".clock-wrap")?.classList.toggle("hidden",!enabled);const side=id==="red-clock"?"red":"blue";el.textContent=formatClock(S.clock?.[side]??600000);el.classList.toggle("clock-active",enabled&&!S.over&&S.turn===side);}}
function tickClock(){if(S.mode!=="bot"||S.over||!S.board?.length||!S.clock)return;const now=Date.now(),elapsed=Math.max(0,now-(S.clock.lastTick||now));S.clock.lastTick=now;S.clock[S.turn]=Math.max(0,S.clock[S.turn]-elapsed);renderClock();if(S.clock[S.turn]===0){const winner=other(S.turn);S.over=true;finish(winner,"Time");status();}else if(elapsed>0)saveActiveGame();}
function status(){renderClock();saveActiveGame();if($("coach-message"))$("coach-message").textContent=marksCoachAdvice();const mine=S.turn===S.color;$("turn-status").textContent=S.over?"Finished":mine?"Your turn":"Opponent's turn";$("status-title").textContent=S.over?"Match finished":mine?"Your move":"Waiting for move";$("status-description").textContent=S.over?(S.winReason?((S.didWin?"You won by ":"Match ended by ")+S.winReason+"."):"Start another match whenever you're ready."):mine?"Select one of your marks, then choose a highlighted square.":"Your opponent is thinking.";$("you-color").textContent=S.color==="red"?"Red":"Blue";$("move-log").innerHTML=S.moves.length?S.moves.slice(-10).reverse().map(x=>"<div>"+x+"</div>").join(""):'<span class="muted">Your match history will appear here.</span>';render();}
function clickCell(r,c){if(S.over||S.turn!==S.color)return;const ca=crownAt(S.board,S.turn);const esc=ca?allMoves(S.board,other(S.turn)).some(m=>m.to[0]===ca[0]&&m.to[1]===ca[1]):false;const escapeMoves=ca?legal(S.board,ca[0],ca[1]):[];if(esc&&escapeMoves.length&&(!S.selected||S.selected[0]!==ca[0]||S.selected[1]!==ca[1])){S.selected=ca;S.legal=escapeMoves;toast("Crown escape: move your Crown.");render();return;}const p=S.board[r][c];if(S.selected&&S.legal.some(q=>q[0]===r&&q[1]===c)){move(S.selected,[r,c],true);return;}if(p&&p.color===S.color){S.selected=[r,c];S.legal=legal(S.board,r,c);}else{S.selected=null;S.legal=[];}render();}
let pendingPromotion=null;
function isPromotionMove(piece,to){return piece?.type==="bulwark"&&((piece.color==="red"&&to[0]===0)||(piece.color==="blue"&&to[0]===S.boardSize-1));}
function requestPromotion(from,to,online){pendingPromotion={from:from.slice(),to:to.slice(),online};$("promotion-dialog").showModal();}
async function move(from,to,online,promotion=null){
 const movingPiece=S.board[from[0]][from[1]];
 const activeCrown=crownAt(S.board,movingPiece?.color||S.turn);
 const crownThreatened=!!activeCrown&&allMoves(S.board,other(movingPiece?.color||S.turn)).some(m=>m.to[0]===activeCrown[0]&&m.to[1]===activeCrown[1]);
 const crownEscapeSquares=activeCrown?legal(S.board,activeCrown[0],activeCrown[1]):[];
 const isCrownEscape=!!(crownThreatened&&crownEscapeSquares.length&&movingPiece?.type==="crown"&&from[0]===activeCrown[0]&&from[1]===activeCrown[1]);
 if(crownThreatened&&crownEscapeSquares.length&&(from[0]!==activeCrown[0]||from[1]!==activeCrown[1])){
  S.selected=activeCrown;S.legal=crownEscapeSquares;toast("Crown Escape: move your Crown.");render();return;
 }
 if(isPromotionMove(movingPiece,to)&&!promotion){if(movingPiece.color===S.color){requestPromotion(from,to,online);return;}promotion="strider";}
 S.lastMoveFrom=from.slice();
 if(online&&S.mode==="online"){const {data,error}=await sb.rpc("submit_marks_move",{p_match_id:S.matchId,p_from_row:from[0],p_from_col:from[1],p_to_row:to[0],p_to_col:to[1],p_promotion:promotion});if(error){toast(error.message);return;}if(data){S.board=data.board;S.lastMove=to;S.turn=data.turn;S.moves=data.moves||[];S.over=data.status==="finished";S.winReason=data.win_reason||null;S.didWin=data.winner===S.user.id;if(S.over&&data.winner===S.user.id&&!S.onlineXpAwarded){S.onlineXpAwarded=true;S.xp+=40;save();toast("Victory! +40 XP");}}S.selected=null;S.legal=[];status();return;}
 const result=playOn(S.board,from,to,promotion),p=result.piece;S.lastMove=to;marksAudio(result.captured?"capture":"move");if(S.puzzleActive){S.puzzleActive=false;S.over=true;S.winReason="Puzzle solved";S.xp+=15;save();toast("Puzzle solved · +15 XP");marksAudio("win");status();return;}S.board=result.board;S.moves.push(p.type+" "+String.fromCharCode(65+from[1])+(S.boardSize-1-from[0])+" → "+String.fromCharCode(65+to[1])+(S.boardSize-1-to[0])+(result.captured?" × "+result.captured.type:"")+(isCrownEscape?" · Crown Escape":""));S.selected=null;S.legal=[];const winReason=evaluateWin(S.board,p.color,result.captured);if(winReason){S.over=true;S.winReason=winReason;finish(p.color,winReason);}else S.turn=other(p.color);status();if(S.mode==="bot"&&!S.over&&S.turn!==S.color)setTimeout(botMove,350);
}
function saveMarksReview(review){
 const history=JSON.parse(localStorage.getItem("marks-reviews")||"[]");
 if(review.matchId&&history.some(x=>x.matchId===review.matchId))return;
 history.unshift(review);localStorage.setItem("marks-reviews",JSON.stringify(history.slice(0,30)));renderMarksReviews();
}
function saveOnlineReview(row){
 if(!row||row.status!=="finished"||!row.id)return;
 saveMarksReview({matchId:row.id,result:row.winner_id===S.user?.id?"Victory":"Defeat",level:"Online",reason:row.state?.win_reason||"Disconnect",moves:row.state?.moves||[],date:row.updated_at||new Date().toISOString()});
}
function finish(winner,reason){S.winReason=reason||S.winReason;S.didWin=winner===S.color;if(S.mode==="bot"&&!S.reviewSaved){saveMarksReview({result:S.didWin?"Victory":"Defeat",level:S.level,reason:S.winReason||reason,moves:S.moves.slice(),date:new Date().toISOString()});S.reviewSaved=true;marksAudio(S.didWin?"win":"loss");}$("status-description").textContent=(winner===S.color?"You won by ":"You lost by ")+(S.winReason||"a winning condition")+".";if(winner===S.color){const gain=25+S.level*3;S.xp+=gain;save();toast("Victory! +"+gain+" XP");}else toast("Match complete. Keep practicing.");}
function botMove(){const botColor=other(S.color),playerColor=S.color;if(S.over||S.turn!==botColor)return;let moves=allMoves(S.board,botColor);const ca=crownAt(S.board,botColor);if(ca&&allMoves(S.board,playerColor).some(m=>m.to[0]===ca[0]&&m.to[1]===ca[1])){const cm=legal(S.board,ca[0],ca[1]);if(cm.length)moves=moves.filter(m=>m.from[0]===ca[0]&&m.from[1]===ca[1]);}if(!moves.length){S.over=true;status();return;}const level=thisLevel(S.level),mistakeChance=Math.max(.03,.48-(level-1)*.05);if(Math.random()<mistakeChance){const random=moves[Math.floor(Math.random()*moves.length)];move(random.from,random.to,false,isPromotionMove(S.board[random.from[0]][random.from[1]],random.to)?"strider":null);return;}const noise=(11-level)*4.5;let best=moves[0],high=-1e9;for(const m of moves){const botPiece=S.board[m.from[0]][m.from[1]],botPromotion=isPromotionMove(botPiece,m.to)?"strider":null;const q=playOn(S.board,m.from,m.to,botPromotion);let score=q.captured?({crown:10000,guardian:8,bulwark:3,strider:6,weaver:5,spark:4}[q.captured.type]):0;score+=(m.to[0]-m.from[0])*.18;score+=(Math.random()-.5)*noise;if(level>=9&&!q.captured){const replies=allMoves(q.board,playerColor);let danger=0;for(const a of replies){const z=playOn(q.board,a.from,a.to);if(z.captured?.type==="crown")danger+=35;else if(z.captured)danger+=4;}score-=danger/Math.max(1,replies.length);}if(score>high){high=score;best=m;}}move(best.from,best.to,false,isPromotionMove(S.board[best.from[0]][best.from[1]],best.to)?"strider":null);}
function thisLevel(n){return Number(n);}
function show(view){const targetId={play:"home-view",game:"game-view",learn:"learn-view",academy:"academy-view",profile:"profile-view",settings:"settings-view",beta:"beta-view",admin:"admin-view"}[view];["home-view","game-view","learn-view","academy-view","profile-view","settings-view","beta-view","admin-view"].forEach(id=>$(id)?.classList.toggle("hidden",id!==targetId));document.querySelectorAll("[data-view]").forEach(b=>b.classList.toggle("active",b.dataset.view===view));if(view==="beta"||view==="admin"){document.querySelector("main")?.classList.add("panel-mode");}else{document.querySelector("main")?.classList.remove("panel-mode");}window.scrollTo({top:0,behavior:"instant"});requestAnimationFrame(()=>{const target=$(targetId);if(target){const y=target.getBoundingClientRect().top+window.scrollY-12;if(y>24)window.scrollTo({top:y,behavior:"instant"});}});}
function randomMatchColor(){const value=new Uint8Array(1);if(globalThis.crypto?.getRandomValues){globalThis.crypto.getRandomValues(value);return(value[0]&1)===0?"red":"blue";}return Date.now()%2===0?"red":"blue";}
function startBot(level){if(MARKS_RUNTIME_FLAGS.bot_matches===false){toast("Bot matches are temporarily disabled.");return;}S.puzzleActive=false;S.backgroundAt=null;S.boardSize=9;S.board=initial();S.winReason=null;S.didWin=false;S.selected=null;S.legal=[];S.color=randomMatchColor();S.turn=S.color;S.mode="bot";S.level=Number(level);S.moves=[];S.over=false;S.winReason=null;S.didWin=false;S.matchId=null;S.clock={red:600000,blue:600000,lastTick:Date.now()};S.reviewSaved=false;$("game-mode-label").textContent="BOT MATCH";$("game-title").textContent="Level "+level+" challenge";$("opponent-name").textContent="Level "+level+" Bot";$("opponent-rank").textContent=level==10?"Godmaster":level>=8?"Master rival":level>=5?"Expert rival":"Practice rival";show("game");status();if(S.turn!==S.color)setTimeout(botMove,350);}
function toast(msg){const t=$("toast");t.textContent=msg;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2500);}
function rank(xp){return ranks.slice().reverse().find(x=>xp>=x[1])||ranks[0];}
function save(){try{localStorage.setItem("marks-xp",String(S.xp));}catch{}profile();if(S.user&&sb&&S.username){sb.rpc("marks_save_my_profile",{p_username:S.username,p_xp:S.xp}).then(({error})=>{if(error)console.warn("Marks cloud profile save failed:",error.message);});}}
async function refreshFriends(){
 const root=$("friends-list");if(!root)return;
 if(!S.user||!sb){root.textContent="Sign in to manage friends.";return;}
 const [friendsResult,challengesResult]=await Promise.all([
  sb.rpc("marks_list_friends"),
  sb.rpc("marks_list_friend_challenges")
 ]);
 if(friendsResult.error){root.textContent=friendsResult.error.message;return;}
 root.replaceChildren();
 const button=(actions,label,handler,kind="secondary")=>{const b=document.createElement("button");b.type="button";b.className=kind;b.textContent=label;b.addEventListener("click",handler);actions.append(b);};
 for(const invite of (challengesResult.data||[])){
  const row=document.createElement("div");row.className="friend-row";
  const info=document.createElement("div"),name=document.createElement("strong"),state=document.createElement("small"),actions=document.createElement("div");
  info.append(name,state);actions.className="friend-actions";name.textContent=invite.challenger_username||"Marks player";state.textContent="Invited you to a match";
  button(actions,"Accept & play",()=>acceptFriendChallenge(invite.challenge_id),"primary");
  row.append(info,actions);root.append(row);
 }
 for(const friend of (friendsResult.data||[])){
  const row=document.createElement("div");row.className="friend-row";
  const info=document.createElement("div"),name=document.createElement("strong"),state=document.createElement("small"),actions=document.createElement("div");
  info.append(name,state);actions.className="friend-actions";name.textContent=friend.username||"Marks player";
  if(friend.relationship==="incoming"){
   state.textContent="Wants to be your friend";
   button(actions,"Accept",async()=>{const {error}=await sb.rpc("marks_accept_friend_request",{p_request_id:friend.request_id});$("friends-message").textContent=error?error.message:"Friend request accepted.";await refreshFriends();},"primary");
  }else if(friend.relationship==="outgoing"){state.textContent="Request sent";}
  else{state.textContent="Friend";button(actions,"Challenge",()=>challengeFriend(friend.player_id),"primary");}
  row.append(info,actions);root.append(row);
 }
 if(!root.children.length){const p=document.createElement("p");p.className="muted";p.textContent="No friends or invitations yet. Add someone using their Marks username.";root.append(p);}
}
async function shareMarksFriendLink(){
 if(!S.user){$("auth-dialog").showModal();toast("Sign in to share your friend link.");return;}
 const username=S.username||S.user.user_metadata?.username||S.user.user_metadata?.display_name;
 if(!username){$("friends-message").textContent="Set and save your Marks username in Settings first.";return;}
 const url=new URL(window.location.href);url.search="";url.hash="";url.searchParams.set("friend",username);
 const link=url.toString();
 try{
  if(navigator.share){await navigator.share({title:"Add me on Marks",text:"Send me a friend request on Marks.",url:link});}
  else if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(link);$("friends-message").textContent="Friend link copied. Share it with your friend.";}
  else{$("friends-message").textContent=link;}
 }catch(error){if(error.name!=="AbortError"){$("friends-message").textContent="Could not share automatically. Copy this link: "+link;}}
}
async function addMarksFriend(){
 if(!S.user){$("auth-dialog").showModal();toast("Sign in to add friends.");return;}
 const username=$("friend-username").value.trim();
 if(!username){$("friends-message").textContent="Enter their Marks username.";return;}
 const {data,error}=await sb.rpc("marks_send_friend_request",{p_username:username});
 if(error){$("friends-message").textContent=error.message;return;}
 $("friend-username").value="";
 $("friends-message").textContent=data?.status==="accepted"?"You are now friends.":"Friend request sent to "+(data?.username||username)+".";
 await refreshFriends();
}
async function challengeFriend(friendId){
 if(!S.user||!sb){$("auth-dialog").showModal();return;}
 const {data,error}=await sb.rpc("marks_challenge_friend",{p_friend_id:friendId});
 if(error){toast(error.message);return;}
 const match=data?.[0];if(!match){toast("Could not create the friend match.");return;}
 openFriendMatch(match.match_id,match.player_color,"Challenge sent — waiting for friend");
}
async function acceptFriendChallenge(challengeId){
 const {data,error}=await sb.rpc("marks_accept_friend_challenge",{p_challenge_id:challengeId});
 if(error){toast(error.message);return;}
 const match=data?.[0];if(!match){toast("This challenge is no longer available.");return;}
 openFriendMatch(match.match_id,match.player_color,"Friend challenge");
 await refreshFriends();
}
function openFriendMatch(matchId,color,title){
 S.backgroundAt=null;S.clock=null;S.matchId=matchId;S.color=color;S.mode="online";S.boardSize=9;S.board=Array.from({length:9},()=>Array(9).fill(null));S.turn="red";S.moves=[];S.over=false;S.winReason=null;S.didWin=false;S.onlineXpAwarded=false;
 $("game-mode-label").textContent="FRIEND MATCH";$("game-title").textContent=title;$("opponent-name").textContent="Friend";$("opponent-rank").textContent="Direct challenge";show("game");status();listen();
}
function profile(){const r=rank(S.xp),next=ranks.find(x=>x[1]>S.xp);$("profile-name").textContent=S.username||S.user?.user_metadata?.display_name||S.user?.email?.split("@")[0]||"Guest player";$("profile-rank").textContent=r[0]+" · Level "+(Math.floor(S.xp/100)+1);$("profile-xp").textContent=S.xp;$("player-xp").textContent=S.xp+" XP · "+r[0];if($("player-display-name"))$("player-display-name").textContent=S.username||S.user?.user_metadata?.display_name||"You";$("xp-progress").style.width=next?((S.xp-r[1])/(next[1]-r[1])*100)+"%":"100%";$("xp-next").textContent=next?(next[1]-S.xp)+" XP until "+next[0]+".":"You reached Godmaster.";}
function account(){ refreshMarksPanels(); refreshFriends(); $("account-label").textContent=S.username||S.user?.user_metadata?.display_name||S.user?.email?.split("@")[0]||"Guest";$("auth-open").textContent=S.user?"Sign out":"Sign in";profile();}
async function authSubmit(){if(!sb){$("auth-message").textContent="Add your Supabase URL and anon key in app.js first.";return;}const email=$("auth-email").value,password=$("auth-password").value;const res=S.auth==="signup"?await sb.auth.signUp({email,password}):await sb.auth.signInWithPassword({email,password});if(res.error){$("auth-message").textContent=res.error.message;return;}if(S.auth==="signup"&&!res.data.session){$("auth-message").textContent="Check your email to confirm your account.";return;}S.user=res.data.user;$("auth-dialog").close();account();toast("Signed in.");}
async function requestPasswordReset(){if(!sb){$("auth-message").textContent="Password recovery is unavailable.";return;}const email=$("auth-email").value.trim();if(!email){$("auth-message").textContent="Enter your account email first.";return;}const redirectTo="https://tvvrgamesmeta-pixel.github.io/Marks/";const {error}=await sb.auth.resetPasswordForEmail(email,{redirectTo});$("auth-message").textContent=error?error.message:"If an account exists for that email, a password reset link has been sent.";}
async function handlePathPasswordRecovery(){if(!sb)return;const base="/Marks/";const path=window.location.pathname;if(!path.startsWith(base))return;const parts=path.slice(base.length).split("/").filter(Boolean);if(parts.length!==2||parts[1]!=="password-reset")return;const tokenHash=decodeURIComponent(parts[0]);if(!tokenHash||tokenHash==="password-reset")return;const {error}=await sb.auth.verifyOtp({token_hash:tokenHash,type:"recovery"});if(error){$("reset-password-message").textContent="This password-reset link is invalid, expired, or already used. Request a new one.";if(!$("reset-password-dialog").open)$("reset-password-dialog").showModal();return;}history.replaceState(null,"",base+"password-reset");if(!$("reset-password-dialog").open)$("reset-password-dialog").showModal();}
async function saveNewPassword(){if(!sb)return;const password=$("new-password").value,confirmPassword=$("confirm-new-password").value;if(password.length<6){$("reset-password-message").textContent="Use at least 6 characters.";return;}if(password!==confirmPassword){$("reset-password-message").textContent="The passwords do not match.";return;}const {error}=await sb.auth.updateUser({password});if(error){$("reset-password-message").textContent=error.message;return;} $("reset-password-dialog").close();$("new-password").value="";$("confirm-new-password").value="";toast("Password updated.");}

async function online(){
 await refreshMarksRuntimeFlags();
 if(MARKS_RUNTIME_FLAGS.maintenance_mode){toast("Marks is temporarily under maintenance.");return;}
 if(MARKS_RUNTIME_FLAGS.online_multiplayer===false){toast("Online multiplayer is temporarily disabled.");return;}
 if(!sb){toast("Add Supabase project URL and anon key in app.js.");return;}
 if(!S.user){$("auth-dialog").showModal();toast("Sign in before finding an opponent.");return;}
 $("play-online").disabled=true;$("play-online").textContent="Finding match…";
 const {data,error}=await sb.rpc("find_or_create_marks_match");
 if(error){$("play-online").disabled=false;$("play-online").textContent="Find an opponent";toast(error.message);return;}
 const m=data?.[0];if(!m){$("play-online").disabled=false;$("play-online").textContent="Find an opponent";toast("Could not create a match. Please try again.");return;}
 S.backgroundAt=null;S.clock=null;S.matchId=m.match_id;S.color=m.player_color;S.mode="online";S.boardSize=9;S.board=Array.from({length:9},()=>Array(9).fill(null));S.turn="red";S.moves=[];S.over=false;S.winReason=null;S.didWin=false;S.onlineXpAwarded=false;
 $("game-mode-label").textContent="ONLINE MATCH";$("game-title").textContent="Finding opponent";$("opponent-name").textContent="Waiting for another player…";$("opponent-rank").textContent="Online";$("play-online").disabled=false;$("play-online").textContent="Find an opponent";show("game");status();listen();
}
function listen(){
 startDisconnectChecks();
 if(S.channel)sb.removeChannel(S.channel);
 if(S.matchPoll)clearInterval(S.matchPoll);
 const matchId=S.matchId;
 const poll=async()=>{
  if(S.mode!=="online"||S.matchId!==matchId)return;
  const {data,error}=await sb.from("marks_matches").select("*").eq("id",matchId).maybeSingle();
  if(error){console.warn("Marks match refresh failed:",error.message);return;}
  if(data)applyMatch(data);
 };
 S.channel=sb.channel("marks-"+matchId).on("postgres_changes",{event:"UPDATE",schema:"public",table:"marks_matches",filter:"id=eq."+matchId},payload=>applyMatch(payload.new)).subscribe(status=>{
  if(status==="CHANNEL_ERROR"||status==="TIMED_OUT")console.warn("Marks realtime unavailable; polling remains active.");
 });
 poll();
 S.matchPoll=setInterval(poll,1800);
}
function applyMatch(row){
 if(!row)return;
 if(row.status==="finished"&&row.state?.board?.length){S.boardSize=row.state.board.length;S.board=row.state.board;S.turn=row.state.turn;S.moves=row.state.moves||[];S.over=true;S.winReason=row.state?.win_reason||"Disconnect";S.didWin=row.winner_id===S.user?.id;if(S.didWin&&!S.onlineXpAwarded){S.onlineXpAwarded=true;S.xp+=40;save();toast("Victory! +40 XP");}saveOnlineReview(row);status();return;}
 if(row.status==="waiting"){if(row.state?.board?.length){S.boardSize=row.state.board.length;S.board=row.state.board;S.turn=row.state.turn||"red";S.moves=row.state.moves||[];render();}S.color=row.white_id===S.user?.id?"red":row.black_id===S.user?.id?"blue":S.color;status();$("game-title").textContent="Waiting for opponent";$("opponent-name").textContent="Searching for a player…";$("status-title").textContent="Matchmaking";$("status-description").textContent="Keep this screen open. Your match starts when another player joins.";return;}
 if(row.state?.board?.length){S.color=row.white_id===S.user?.id?"red":row.black_id===S.user?.id?"blue":S.color;const remoteMoves=row.state.moves||[];const latestMove=remoteMoves[remoteMoves.length-1];if(latestMove&&latestMove!==S.moves[S.moves.length-1]){const coords=latestMove.match(/([A-I])([1-9]) → ([A-I])([1-9])/);if(coords){S.lastMoveFrom=[9-Number(coords[2]),coords[1].charCodeAt(0)-65];S.lastMove=[9-Number(coords[4]),coords[3].charCodeAt(0)-65];}}S.boardSize=row.state.board.length;S.board=row.state.board;S.turn=row.state.turn;S.moves=remoteMoves;S.over=row.status==="finished";S.winReason=row.state?.win_reason||null;S.didWin=row.winner_id===S.user.id;$("game-title").textContent="Live match";$("opponent-name").textContent="Online opponent";$("opponent-rank").textContent="Marks player";if(S.over){$("status-description").textContent=(row.winner_id===S.user.id?"You won by ":"Match ended by ")+(S.winReason||"a winning condition")+".";if(row.winner_id===S.user.id&&!S.onlineXpAwarded){S.onlineXpAwarded=true;S.xp+=40;save();toast("Victory! +40 XP");}saveOnlineReview(row);}status();}
}
function init(){
 initBetaPanel();initAdminPanel();S.boardSize=9;setInterval(tickClock,200);const versionLabel=$("app-version");if(versionLabel)versionLabel.textContent=APP_VERSION;document.addEventListener("dblclick",e=>e.preventDefault(),{passive:false});document.addEventListener("gesturestart",e=>e.preventDefault(),{passive:false});let lastTouchEnd=0;document.addEventListener("touchend",e=>{const now=Date.now();if(now-lastTouchEnd<=320)e.preventDefault();lastTouchEnd=now;},{passive:false});try{S.xp=Number(localStorage.getItem("marks-xp")||0);S.username=localStorage.getItem("marks-username")||"";S.boardTheme=localStorage.getItem("marks-board-theme")||"classic";}catch{}localStorage.removeItem("marks-christmas-theme");applyTheme();$("username-setting").value=S.username;$("board-theme").value=S.boardTheme;$("public-christmas-toggle").checked=localStorage.getItem("marks-beta-christmas-theme")==="on";$("public-piece-skin").value=localStorage.getItem("marks-beta-piece-skin")||"classic";$("public-xmas-variant").value=localStorage.getItem("marks-xmas-variant")||"evergreen";profile();const mini=$("mini-board"),demo=initial();for(let r=0;r<9;r++)for(let c=0;c<9;c++){const el=document.createElement("div");el.className="mini-cell "+((r+c)%2?"dark":"light");if(demo[r][c]){const im=document.createElement("img");im.src="./assets/pieces/"+demo[r][c].color+"/"+symbols[demo[r][c].type]+".svg";im.alt=demo[r][c].type;im.className="mini-piece "+(demo[r][c].color==="red"?"red-piece":"blue-piece");el.append(im);}mini.append(el);}document.querySelectorAll("[data-view]").forEach(b=>b.onclick=()=>show(b.dataset.view));$("play-bot").onclick=()=>$("bot-dialog").showModal();$("learn-play").onclick=()=>$("bot-dialog").showModal();$("start-bot").onclick=e=>{e.preventDefault();$("bot-dialog").close();startBot($("bot-level").value);};$("confirm-promotion").onclick=()=>{if(!pendingPromotion)return;const choice=$("promotion-type").value,pending=pendingPromotion;pendingPromotion=null;$("promotion-dialog").close();move(pending.from,pending.to,pending.online,choice);};$("promotion-dialog").addEventListener("cancel",()=>{pendingPromotion=null;});$("play-online").onclick=online;$("friend-add-button")?.addEventListener("click",addMarksFriend);$("friend-link-button")?.addEventListener("click",shareMarksFriendLink);const friendFromLink=new URLSearchParams(location.search).get("friend");if(friendFromLink){$("friend-username").value=friendFromLink;$("friends-message").textContent="Friend link opened. Sign in, then tap Add friend to send a request.";show("profile");}setInterval(()=>{if(S.user)refreshFriends();},7000);$("friend-username")?.addEventListener("keydown",e=>{if(e.key==="Enter")addMarksFriend();});$("back-home").onclick=()=>show("play");$("resign-match").onclick=()=>{if(confirm("Resign this match?")){S.over=true;status();toast("You resigned.");}};$("auth-open").onclick=async()=>{if(S.user){await sb?.auth.signOut();S.user=null;if(S.channel){sb?.removeChannel(S.channel);S.channel=null;}account();}else $("auth-dialog").showModal();};$("auth-form").onsubmit=e=>{e.preventDefault();authSubmit();};$("forgot-password")?.addEventListener("click",requestPasswordReset);$("reset-password-form")?.addEventListener("submit",e=>{e.preventDefault();saveNewPassword();});$("auth-toggle").onclick=()=>{S.auth=S.auth==="signin"?"signup":"signin";$("auth-title").textContent=S.auth==="signup"?"Create your account.":"Welcome back.";$("auth-submit").textContent=S.auth==="signup"?"Sign up":"Sign in";$("auth-toggle").textContent=S.auth==="signup"?"Already have an account? Sign in":"Need an account? Sign up";};$("save-settings").onclick=async()=>{const requestedName=$("username-setting").value.trim();if(S.user){if(!requestedName){$("settings-message").textContent="Choose a username before saving.";return;}const {data:profileRows,error}=await sb.rpc("marks_save_my_profile",{p_username:requestedName,p_xp:S.xp});if(error){$("settings-message").textContent=error.message;toast(error.message);return;}const savedName=profileRows?.[0]?.username||requestedName;const {error:metaError}=await sb.auth.updateUser({data:{username:savedName,display_name:savedName}});if(metaError)console.warn("Marks auth metadata sync failed:",metaError.message);S.username=savedName;}else{S.username=requestedName;}S.boardTheme=$("board-theme").value;try{localStorage.setItem("marks-username",S.username);localStorage.setItem("marks-board-theme",S.boardTheme);localStorage.setItem("marks-beta-piece-skin",$("public-piece-skin").value);localStorage.setItem("marks-xmas-variant",$("public-xmas-variant").value);localStorage.setItem("marks-beta-christmas-theme",$("public-christmas-toggle").checked?"on":"off");}catch{}applyTheme();account();if(!$("settings-message").textContent.startsWith("Username saved to your Marks profile"))$("settings-message").textContent=S.user?"Username synced to Supabase. Your settings are saved.":"Settings saved on this device. Sign in to publish your username.";toast("Settings saved.");};$("board-theme").onchange=()=>{S.boardTheme=$("board-theme").value;applyTheme();};$("public-christmas-toggle")?.addEventListener("change",e=>{localStorage.setItem("marks-beta-christmas-theme",e.target.checked?"on":"off");applyTheme();});$("public-piece-skin")?.addEventListener("change",e=>{localStorage.setItem("marks-beta-piece-skin",e.target.value);applyBetaPieceSkin();});$("public-xmas-variant")?.addEventListener("change",e=>{localStorage.setItem("marks-xmas-variant",e.target.value);applyBetaPieceSkin();applyTheme();});if(sb){sb.auth.onAuthStateChange((event,session)=>{if(event==="PASSWORD_RECOVERY"){setTimeout(()=>$("reset-password-dialog")?.showModal(),0);}if(event==="SIGNED_OUT"){S.user=null;account();}});handlePathPasswordRecovery();sb.auth.getSession().then(async({data})=>{S.user=data.session?.user||null;if(S.user){const {data:profileRows,error:profileError}=await sb.rpc("marks_get_my_profile");const cloudProfile=profileRows?.[0];if(profileError)console.warn("Marks cloud profile load failed:",profileError.message);if(cloudProfile){S.username=cloudProfile.username||S.user.user_metadata?.username||S.user.user_metadata?.display_name||S.username;S.xp=Math.max(S.xp,Number(cloudProfile.xp)||0);try{localStorage.setItem("marks-username",S.username);localStorage.setItem("marks-xp",String(S.xp));}catch{}}else{const syncedName=S.user.user_metadata?.username||S.user.user_metadata?.display_name;if(syncedName){S.username=syncedName;const {error:seedError}=await sb.rpc("marks_save_my_profile",{p_username:syncedName,p_xp:S.xp});if(seedError)console.warn("Marks profile initialization failed:",seedError.message);}}$("username-setting").value=S.username;}account();await refreshMarksRuntimeFlags();await refreshMarksPanels();await restoreActiveGame();});}else {account();restoreActiveGame();}document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden")markAppAway();else {handleAppReturn();refreshMarksPanels();refreshMarksRuntimeFlags();}});window.addEventListener("pagehide",markAppAway);window.addEventListener("pageshow",handleAppReturn);if("serviceWorker"in navigator)addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));}

function saveActiveGame(){
 if(!S.board?.length)return;
 try{localStorage.setItem(ACTIVE_GAME_KEY,JSON.stringify({board:S.board,boardSize:S.boardSize,selected:S.selected,legal:S.legal,turn:S.turn,mode:S.mode,level:S.level,matchId:S.matchId,color:S.color,moves:S.moves,over:S.over,winReason:S.winReason,didWin:S.didWin,onlineXpAwarded:S.onlineXpAwarded,backgroundAt:S.backgroundAt,clock:S.clock}));}catch{}
}
function loadActiveGame(){try{return JSON.parse(localStorage.getItem(ACTIVE_GAME_KEY)||"null");}catch{return null;}}
async function restoreActiveGame(){
 const saved=loadActiveGame();if(!saved||!saved.board?.length||saved.over)return;
 Object.assign(S,{board:saved.board,boardSize:saved.boardSize||9,selected:saved.selected||null,legal:saved.legal||[],turn:saved.turn||"red",mode:saved.mode||"bot",level:saved.level||1,matchId:saved.matchId||null,color:saved.color||"red",moves:saved.moves||[],over:false,winReason:saved.winReason||null,didWin:false,onlineXpAwarded:!!saved.onlineXpAwarded,backgroundAt:saved.backgroundAt||null,clock:saved.clock||{red:600000,blue:600000,lastTick:Date.now()}});
 if(S.mode==="online"){
  if(!S.user||!S.matchId)return;
  const awayFor=S.backgroundAt?Date.now()-S.backgroundAt:0;
  const {data,error}=await sb.rpc("process_marks_disconnect",{p_match_id:S.matchId,p_action:awayFor>DISCONNECT_GRACE_MS?"forfeit":"resume"});
  if(error){toast("Could not restore online match: "+error.message);return;}
  if(data?.status==="finished"){applyMatch(data);S.over=true;status();localStorage.removeItem(ACTIVE_GAME_KEY);toast("Match resigned after the 10-second grace period.");return;}
  S.backgroundAt=null;
  const {data:row,error:readError}=await sb.from("marks_matches").select("*").eq("id",S.matchId).single();
  if(readError){toast(readError.message);return;}
  show("game");if(row)applyMatch(row);listen();startDisconnectChecks();
 }else{
  const awayFor=S.backgroundAt?Date.now()-S.backgroundAt:0;
  if(awayFor>DISCONNECT_GRACE_MS){S.over=true;S.winReason="Disconnect";S.backgroundAt=null;show("game");status();localStorage.removeItem(ACTIVE_GAME_KEY);toast("Bot match resigned after 10 seconds away.");return;}
  S.backgroundAt=null;show("game");status();
 }
}
function markAppAway(){
 if(!S.board?.length||S.over||S.backgroundAt)return;
 S.backgroundAt=Date.now();saveActiveGame();
 if(S.mode==="online"&&S.matchId&&S.user&&sb)sb.rpc("process_marks_disconnect",{p_match_id:S.matchId,p_action:"disconnect"}).then(({error})=>{if(error)console.warn("Disconnect grace period failed:",error.message);});
}
async function handleAppReturn(){
 if(document.visibilityState==="hidden")return;
 const saved=loadActiveGame();if(!saved||!S.board?.length||S.over)return;
 const awayAt=S.backgroundAt||saved.backgroundAt;if(!awayAt)return;
 const awayFor=Date.now()-awayAt;
 if(S.mode==="online"&&S.matchId&&S.user&&sb){
  const {data,error}=await sb.rpc("process_marks_disconnect",{p_match_id:S.matchId,p_action:awayFor>DISCONNECT_GRACE_MS?"forfeit":"resume"});
  if(error){toast("Could not resume match: "+error.message);return;}
  if(data?.status==="finished"){applyMatch(data);S.over=true;S.backgroundAt=null;status();localStorage.removeItem(ACTIVE_GAME_KEY);toast("Match resigned after the 10-second grace period.");return;}
  S.backgroundAt=null;saveActiveGame();return;
 }
 if(awayFor>DISCONNECT_GRACE_MS){S.over=true;S.winReason="Disconnect";S.backgroundAt=null;status();localStorage.removeItem(ACTIVE_GAME_KEY);toast("Bot match resigned after 10 seconds away.");return;}
 S.backgroundAt=null;status();
}
let disconnectCheckTimer=null;
function startDisconnectChecks(){
 if(disconnectCheckTimer)clearInterval(disconnectCheckTimer);
 if(S.mode==="online"&&S.matchId&&S.user&&sb)disconnectCheckTimer=setInterval(checkDisconnectDeadline,1500);
}
async function checkDisconnectDeadline(){
 if(document.visibilityState==="hidden"||S.mode!=="online"||!S.matchId||!S.user||!sb||S.over)return;
 const {data,error}=await sb.rpc("process_marks_disconnect",{p_match_id:S.matchId,p_action:"check"});
 if(error)return;
 if(data?.status==="finished"){applyMatch(data);S.over=true;S.backgroundAt=null;status();localStorage.removeItem(ACTIVE_GAME_KEY);toast("Opponent resigned after the 10-second grace period.");}
}

function applyTheme(){const themes={classic:["#dce5d4","#788e7b"],ocean:["#d9e9ed","#547f91"],violet:["#e4dff0","#81739c"],slate:["#d6dbe0","#727d8b"],sand:["#eee1c7","#b59b72"],christmas:["#f2e1c9","#276447"]};const seasonal=localStorage.getItem("marks-beta-christmas-theme")==="on";const variant=localStorage.getItem("marks-xmas-variant")||"evergreen";const xmas={evergreen:["#f2e1c9","#276447"],cranberry:["#f3dfd9","#8f2634"],winter:["#e7f0f5","#527d9b"],gold:["#f5e7bd","#8b6a2c"]};const t=seasonal?(xmas[variant]||themes.christmas):(themes[S.boardTheme]||themes.classic);document.documentElement.style.setProperty("--tile1",t[0]);document.documentElement.style.setProperty("--tile2",t[1]);document.body.dataset.boardTheme=S.boardTheme;document.body.dataset.christmas=seasonal?"on":"off";const preview=$("theme-preview");if(preview)preview.style.setProperty("--preview-a",t[0]),preview.style.setProperty("--preview-b",t[1]);applyBetaPieceSkin();}

function marksCoachAdvice(){if(!S.board?.length)return "Start a match to receive advice.";const crown=crownAt(S.board,S.turn);if(crown&&allMoves(S.board,other(S.turn)).some(m=>m.to[0]===crown[0]&&m.to[1]===crown[1]))return "Crown's Escape: your Crown is threatened. Move it if it has a legal square.";const moves=allMoves(S.board,S.turn),captures=moves.filter(m=>S.board[m.to[0]][m.to[1]]);if(captures.length)return "Coach: you have "+captures.length+" capture option(s). Check whether each capture advances one of your victory conditions.";return "Coach: improve your piece activity and keep a route open for your Bulwarks. Watch the Crown's safety.";}
function crownAt(board,color){for(let r=0;r<board.length;r++)for(let c=0;c<board[r].length;c++)if(board[r][c]?.type==="crown"&&board[r][c]?.color===color)return [r,c];return null;}
function marksAudio(kind){if(localStorage.getItem("marks-sound")==="off")return;try{const C=window.AudioContext||window.webkitAudioContext,ctx=new C(),o=ctx.createOscillator(),g=ctx.createGain();o.connect(g);g.connect(ctx.destination);o.frequency.value=kind==="capture"?230:kind==="win"?680:440;g.gain.setValueAtTime(.06,ctx.currentTime);g.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+.12);o.start();o.stop(ctx.currentTime+.13);o.onended=()=>ctx.close();}catch{}}
function renderMarksReviews(){
 const history=JSON.parse(localStorage.getItem("marks-reviews")||"[]");
 const list=$("review-list");if(!list)return;
 list.innerHTML=history.length?history.map((x,i)=>'<button class="review-item" data-review="'+i+'"><strong>'+x.result+' · '+(x.level==="Online"?"Online match":"Level "+x.level)+'</strong><small>'+x.moves.length+' moves · '+x.reason+'</small></button>').join(""):'<p class="muted">Finish a bot or online match to create your first review.</p>';
 document.querySelectorAll("[data-review]").forEach(b=>b.onclick=()=>{
  const x=history[Number(b.dataset.review)];$("review-title").textContent=x.result+" · "+(x.level==="Online"?"Online match":"Level "+x.level);
  $("review-plies").innerHTML=x.moves.map((m,i)=>'<p class="review-ply">'+(i+1)+'. '+m+' <strong>'+(m.includes("Crown Escape")?"Crown Escape":i%4===0?"Masterstroke":i%3===0?"Strong Mark":"Steady Move")+'</strong></p>').join("");
  $("review-detail").classList.remove("hidden");
 });
}
function initAcademy(){$("puzzle-start")?.addEventListener("click",()=>{S.board=Array.from({length:9},()=>Array(9).fill(null));S.board[4][4]={type:"bulwark",color:"red"};S.board[3][5]={type:"bulwark",color:"blue"};S.boardSize=9;S.mode="puzzle";S.color="red";S.turn="red";S.over=false;S.moves=[];S.selected=null;S.legal=[];S.puzzleActive=true;show("game");$("game-mode-label").textContent="TACTICAL PUZZLE";$("game-title").textContent="Diagonal Bulwark capture";$("opponent-name").textContent="Puzzle position";$("opponent-rank").textContent="Find the capture";status();toast("Capture the blue Bulwark diagonally.");});document.querySelector('[data-view="academy"]')?.addEventListener("click",()=>show("academy"));$("open-academy")?.addEventListener("click",()=>show("academy"));$("academy-play")?.addEventListener("click",()=>{show("play");$("bot-dialog").showModal();});$("sound-toggle")?.addEventListener("change",e=>localStorage.setItem("marks-sound",e.target.checked?"on":"off"));if($("sound-toggle"))$("sound-toggle").checked=localStorage.getItem("marks-sound")!=="off";renderMarksReviews();}



let marksBetaEnabled=false,marksAdminToken=null,marksAdminExpiry=0,MARKS_RUNTIME_FLAGS={};
async function refreshMarksRuntimeFlags(){if(!sb)return MARKS_RUNTIME_FLAGS;const {data,error}=await sb.rpc("marks_get_runtime_flags");if(!error&&data)MARKS_RUNTIME_FLAGS=data;return MARKS_RUNTIME_FLAGS;}
const MARKS_ADMIN_CONTROLS=[["maintenance_mode","Maintenance mode","Platform"],["online_multiplayer","Online multiplayer","Platform"],["new_account_signups","New account signups","Platform"],["bot_matches","Bot matches","Gameplay"],["ranked_queue","Ranked queue","Gameplay"],["matchmaking_queue","Matchmaking queue","Gameplay"],["disconnect_forfeit","Disconnect forfeit","Gameplay"],["xp_rewards","XP rewards","Gameplay"],["daily_challenges","Daily challenges","Gameplay"],["seasonal_events","Seasonal events","Gameplay"],["beta_access","Beta access","Beta"],["beta_badge","Beta tester badge","Beta"],["beta_changelog","Beta changelog","Beta"],["beta_feedback","Beta feedback form","Beta"],["beta_feature_voting","Feature voting","Beta"],["beta_theme_lab","Experimental theme lab","Beta"],["beta_piece_skins","Experimental piece skins","Beta"],["beta_board_effects","Board effects","Beta"],["beta_snow_effects","Snow effects","Beta"],["beta_sound_pack","Seasonal sound pack","Beta"],["beta_animations","Experimental animations","Beta"],["beta_profile_frames","Profile frames","Beta"],["beta_match_reviews","Advanced match reviews","Beta"],["beta_bot_lab","Bot difficulty lab","Beta"],["beta_puzzle_editor","Puzzle editor","Beta"],["beta_position_analysis","Position analysis","Beta"],["beta_opening_book","Opening library","Beta"],["beta_rule_variants","Experimental rule variants","Beta"],["beta_spectator_mode","Spectator mode","Beta"],["beta_match_replays","Match replays","Beta"],["beta_custom_boards","Custom board creator","Beta"],["beta_custom_pieces","Custom piece creator","Beta"],["beta_colorblind_palette","Color-blind palettes","Beta"],["beta_compact_layout","Compact layout","Beta"],["beta_haptics","Haptic feedback","Beta"],["beta_stats_dashboard","Expanded statistics","Beta"],["public_profiles","Public player profiles","Community"],["friends_system","Friends system","Community"],["clubs","Clubs","Community"],["tournaments","Tournaments","Community"],["chat","In-game chat","Community"],["announcement_banner","Announcement banner","Community"],["leaderboards","Leaderboards","Community"],["account_export","Account data export","Accounts"],["account_deletion","Account deletion requests","Accounts"],["new_player_tutorial","New player tutorial","Experience"],["accessibility_options","Accessibility options","Experience"],["debug_metrics","Debug metrics","Operations"],["audit_logging","Admin audit log","Operations"],["rate_limit_guard","Rate-limit guard","Security"]];
const MARKS_BETA_VOTES=[["theme_lab","Christmas theme lab"],["piece_skins","Piece skin lab"],["bot_lab","Bot difficulty lab"],["puzzle_editor","Puzzle editor"],["match_replays","Match replays"],["spectator_mode","Spectator mode"],["position_analysis","Position analysis"]];
function setPanelMessage(id,message,isError=false){const el=$(id);if(el){el.textContent=message;el.classList.toggle("error",!!isError);}}
async function refreshMarksPanels(){
 if(!sb||!S.user){
  marksBetaEnabled=false;
  $("beta-unlock-box")?.classList.remove("hidden");
  $("beta-member-content")?.classList.add("hidden");
  $("beta-status-pill").textContent="ACCESS NOT GRANTED";
  $("beta-status-pill").classList.remove("active");
  applyTheme();return;
 }
 await refreshMarksRuntimeFlags();
 const {data,error}=await sb.rpc("marks_beta_status");
 if(error){setPanelMessage("beta-status-message",error.message,true);return;}
 marksBetaEnabled=!!data?.enabled&&MARKS_RUNTIME_FLAGS.beta_access!==false;
 $("beta-unlock-box")?.classList.toggle("hidden",marksBetaEnabled);
 $("beta-member-content")?.classList.toggle("hidden",!marksBetaEnabled);
 $("beta-status-pill").textContent=marksBetaEnabled?"BETA ACCESS ACTIVE":"ACCESS NOT GRANTED";
 $("beta-status-pill").classList.toggle("active",marksBetaEnabled);
 if(!marksBetaEnabled){localStorage.removeItem("marks-beta-piece-skin");}
 applyTheme();
}
async function unlockMarksBeta(){
 if(!S.user){toast("Sign in before entering beta access.");$("auth-dialog").showModal();return;}
 const key=$("beta-secret-key").value;
 if(key.length!==20){setPanelMessage("beta-status-message","Enter the 20-character Secret key.",true);return;}
 const {data,error}=await sb.rpc("marks_beta_unlock",{p_key:key});
 $("beta-secret-key").value="";
 if(error){setPanelMessage("beta-status-message",error.message,true);return;}
 await refreshMarksPanels();setPanelMessage("beta-status-message",data?.enabled?"Beta tester access granted.":"Access could not be confirmed.");toast("Beta tester access enabled.");
}
function applyBetaPieceSkin(){
 const skin=localStorage.getItem("marks-beta-piece-skin")||"classic";
 const variant=localStorage.getItem("marks-xmas-variant")||"evergreen";
 document.body.dataset.pieceSkin=skin;document.body.dataset.xmasVariant=variant;
 const skinSelect=$("beta-piece-skin")||$("public-piece-skin");if(skinSelect)skinSelect.value=skin;
 const themeSelect=$("beta-xmas-variant")||$("public-xmas-variant");if(themeSelect)themeSelect.value=variant;
}
function initBetaPanel(){
 const voteRoot=$("beta-vote-list");
 if(voteRoot){MARKS_BETA_VOTES.forEach(([key,label])=>{const button=document.createElement("button");button.type="button";button.dataset.betaVote=key;button.textContent="Vote: "+label;voteRoot.append(button);});}
 $("beta-piece-skin")?.addEventListener("change",e=>{localStorage.setItem("marks-beta-piece-skin",e.target.value);applyBetaPieceSkin();toast("Piece skin preview applied.");});
 $("beta-unlock-button")?.addEventListener("click",unlockMarksBeta);
 $("beta-secret-key")?.addEventListener("keydown",e=>{if(e.key==="Enter")unlockMarksBeta();});
 $("beta-feedback-submit")?.addEventListener("click",async()=>{
  if(!S.user){toast("Sign in to send feedback.");$("auth-dialog").showModal();return;}
  if(!sb){setPanelMessage("beta-feedback-status","Feedback service is unavailable.",true);return;}
  const category=$("beta-feedback-category").value,message=$("beta-feedback-text").value.trim();
  const {error}=await sb.rpc("marks_beta_submit_feedback",{p_category:category,p_message:message});
  if(error){setPanelMessage("beta-feedback-status",error.message,true);return;}
  $("beta-feedback-text").value="";setPanelMessage("beta-feedback-status","Feedback sent to the Marks team."); 
 });
 $("beta-vote-list")?.addEventListener("click",async e=>{
  const button=e.target.closest("[data-beta-vote]");if(!button)return;
  if(!S.user){toast("Sign in to vote.");$("auth-dialog").showModal();return;}
  if(!sb){setPanelMessage("beta-vote-status","Voting service is unavailable.",true);return;}
  button.disabled=true;const {error}=await sb.rpc("marks_beta_vote",{p_feature_key:button.dataset.betaVote});
  if(error){button.disabled=false;setPanelMessage("beta-vote-status",error.message,true);}else{button.textContent="Vote recorded";setPanelMessage("beta-vote-status","Your vote has been recorded.");}
 });
 applyBetaPieceSkin();
}
async function marksAdminRpc(action,target=null,value=null){
 if(!marksAdminToken||Date.now()>marksAdminExpiry)throw new Error("Admin session expired. Unlock the panel again.");
 const {data,error}=await sb.rpc("marks_admin_action",{p_token:marksAdminToken,p_action:action,p_target:target,p_value:value});
 if(error)throw error;return data;
}
function renderAdminControls(items){
 const root=$("admin-controls-list");if(!root)return;root.replaceChildren();
 const valid=Array.isArray(items)?items:[];
 const categories=[...new Set(valid.map(x=>x.category))];
 for(const category of categories){
  const group=document.createElement("section");group.className="admin-control-group";
  const heading=document.createElement("h3");heading.textContent=category;group.append(heading);
  valid.filter(x=>x.category===category).forEach(item=>{
   const row=document.createElement("label");row.className="admin-control-row";
   const copy=document.createElement("span");copy.textContent=item.label;
   const toggle=document.createElement("input");toggle.type="checkbox";toggle.checked=!!item.enabled;toggle.dataset.control=item.key;
   toggle.addEventListener("change",async()=>{
    toggle.disabled=true;
    try{await marksAdminRpc("set_control",item.key,{enabled:toggle.checked});setPanelMessage("admin-status-message",item.label+" saved.");}
    catch(error){toggle.checked=!toggle.checked;setPanelMessage("admin-status-message",error.message,true);}
    finally{toggle.disabled=false;}
   });
   row.append(copy,toggle);group.append(row);
  });
  root.append(group);
 }
 $("admin-control-count").textContent=valid.length+" / 50 controls";
}
async function loadMarksAdminControls(){
 const data=await marksAdminRpc("get_controls");renderAdminControls(data);
}
async function adminUnlock(){
 if(!S.user){toast("Sign in before unlocking the admin panel.");$("auth-dialog").showModal();return;}
 const key=$("admin-secret-key").value;
 if(key.length!==20){setPanelMessage("admin-status-message","Enter the 20-character Secret key.",true);return;}
 const {data,error}=await sb.rpc("marks_admin_unlock",{p_key:key});
 $("admin-secret-key").value="";
 if(error){setPanelMessage("admin-status-message",error.message,true);return;}
 marksAdminToken=data.token;marksAdminExpiry=Date.now()+(data.expires_in||14400)*1000;
 $("admin-unlock-box").classList.add("hidden");$("admin-console").classList.remove("hidden");
 setPanelMessage("admin-status-message","Admin session active for up to four hours.");
 try{await loadMarksAdminControls();}catch(err){setPanelMessage("admin-status-message",err.message,true);}
}
async function adminShowList(action,title){
 try{const data=await marksAdminRpc(action);const root=$("admin-data-output");root.replaceChildren();
 const h=document.createElement("h3");h.textContent=title;root.append(h);
 if(!Array.isArray(data)||!data.length){const p=document.createElement("p");p.textContent="No records.";root.append(p);return;}
 data.forEach(item=>{const row=document.createElement("pre");row.textContent=JSON.stringify(item,null,2);root.append(row);});
 }catch(error){setPanelMessage("admin-status-message",error.message,true);}
}
function initAdminPanel(){
 $("admin-unlock-button")?.addEventListener("click",adminUnlock);
 $("admin-secret-key")?.addEventListener("keydown",e=>{if(e.key==="Enter")adminUnlock();});
 $("admin-refresh-controls")?.addEventListener("click",()=>loadMarksAdminControls().catch(e=>setPanelMessage("admin-status-message",e.message,true)));
 $("admin-revoke-all-beta")?.addEventListener("click",async()=>{
  if(!confirm("Revoke beta tester access for EVERY account? This cannot be undone."))return;
  try{await marksAdminRpc("revoke_all_beta");marksBetaEnabled=false;await refreshMarksPanels();setPanelMessage("admin-status-message","All beta tester access has been revoked.");}
  catch(error){setPanelMessage("admin-status-message",error.message,true);}
 });
 $("admin-list-beta")?.addEventListener("click",()=>adminShowList("list_beta","Active beta testers"));
 $("admin-list-feedback")?.addEventListener("click",()=>adminShowList("list_feedback","Beta feedback"));
 $("admin-list-votes")?.addEventListener("click",()=>adminShowList("list_votes","Feature votes"));
 $("admin-grant-beta")?.addEventListener("click",async()=>{
  const id=$("admin-user-id").value.trim();if(!id)return setPanelMessage("admin-status-message","Enter a Supabase user UUID.");
  try{await marksAdminRpc("grant_beta",id);setPanelMessage("admin-status-message","Beta access granted to "+id);}
  catch(error){setPanelMessage("admin-status-message",error.message,true);}
 });
 $("admin-revoke-beta")?.addEventListener("click",async()=>{
  const id=$("admin-user-id").value.trim();if(!id)return setPanelMessage("admin-status-message","Enter a Supabase user UUID.");
  try{await marksAdminRpc("revoke_beta",id);setPanelMessage("admin-status-message","Beta access revoked for "+id);if(S.user?.id===id)await refreshMarksPanels();}
  catch(error){setPanelMessage("admin-status-message",error.message,true);}
 });
 $("admin-save-minimum")?.addEventListener("click",async()=>{
  try{const version=$("admin-min-version").value.trim();const data=await marksAdminRpc("set_minimum_version",null,{version});setPanelMessage("admin-status-message","Minimum supported version: "+data.minimum_version);}
  catch(error){setPanelMessage("admin-status-message",error.message,true);}
 });
 $("admin-signout")?.addEventListener("click",async()=>{
  try{await marksAdminRpc("end_session");}catch{}
  marksAdminToken=null;marksAdminExpiry=0;$("admin-console").classList.add("hidden");$("admin-unlock-box").classList.remove("hidden");$("admin-data-output").replaceChildren();setPanelMessage("admin-status-message","Admin session ended.");
 });
}

let marksReleaseGateBlocked=false;
function compareMarksVersions(a,b){
 const left=String(a||"0").split(".").map(n=>parseInt(n,10)||0),right=String(b||"0").split(".").map(n=>parseInt(n,10)||0);
 for(let i=0;i<Math.max(left.length,right.length);i++){const x=left[i]||0,y=right[i]||0;if(x!==y)return x<y?-1:1;}
 return 0;
}
function removeReleaseGateChecking(){document.getElementById("marks-release-check")?.remove();}
function showMarksUpdateGate(message){
 if(marksReleaseGateBlocked)return;
 marksReleaseGateBlocked=true;
 let overlay=document.getElementById("marks-release-gate");
 if(!overlay){overlay=document.createElement("div");overlay.id="marks-release-gate";overlay.className="marks-release-gate";overlay.setAttribute("role","alertdialog");overlay.setAttribute("aria-modal","true");overlay.setAttribute("aria-labelledby","marks-release-title");document.body.appendChild(overlay);}
 overlay.innerHTML='<div class="marks-release-card"><p class="eyebrow">UPDATE REQUIRED</p><h2 id="marks-release-title"></h2><button id="marks-release-okay" class="primary">Okay</button></div>';
 overlay.querySelector("h2").textContent=message||"Please update to the lastest version";
 overlay.querySelector("#marks-release-okay").addEventListener("click",()=>{
   try{window.close();}catch{}
   window.setTimeout(()=>{try{window.location.replace("about:blank");}catch{document.body.replaceChildren();}},120);
 });
 overlay.querySelector("#marks-release-okay").focus();
}
async function checkMarksReleaseGate(){
 if(!sb)return;
 try{
  const request=sb.rpc("get_marks_release_gate");
  const result=await Promise.race([request,new Promise(resolve=>setTimeout(()=>resolve({error:new Error("Release check timed out")}),5000))]);
  if(result.error)return;
  const config=Array.isArray(result.data)?result.data[0]:result.data;
  if(config?.enabled&&compareMarksVersions(APP_VERSION,config.minimum_version)<0){
   showMarksUpdateGate(config.message);
  }
 }catch(error){console.warn("Marks release check unavailable:",error);}
}

checkMarksReleaseGate();
setInterval(checkMarksReleaseGate,60000);
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")checkMarksReleaseGate(false);});
init();
initAcademy();