const APP_VERSION="1.0.5.1",ACTIVE_GAME_KEY="marks-active-game",DISCONNECT_GRACE_MS=10000;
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
function render(){const root=$("board");root.style.setProperty("--board-size",S.boardSize);const files=$("board-files"),ranks=$("board-ranks");if(files&&files.childElementCount!==S.boardSize){files.innerHTML="";ranks.innerHTML="";for(let i=0;i<S.boardSize;i++){const a=document.createElement("span"),b=document.createElement("span");a.textContent=String.fromCharCode(65+i);b.textContent=String(S.boardSize-i);files.append(a);ranks.append(b);}}root.innerHTML="";for(let r=0;r<S.boardSize;r++)for(let c=0;c<S.boardSize;c++){const p=S.board[r]?.[c]||null,el=document.createElement("button");el.className="cell "+((r+c)%2?"dark":"light");el.type="button";el.setAttribute("role","gridcell");if(S.selected&&S.selected[0]===r&&S.selected[1]===c)el.classList.add("selected");if(S.legal.some(q=>q[0]===r&&q[1]===c))el.classList.add(p?"capture":"legal");if(S.lastMove&&S.lastMove[0]===r&&S.lastMove[1]===c)el.classList.add("last-move");if(p){const span=document.createElement("img");const arriving=S.lastMoveFrom&&S.lastMove&&S.lastMove[0]===r&&S.lastMove[1]===c;span.className="piece-svg "+(p.color==="red"?"red-side":"blue-side")+(arriving?" piece-arrive":"");if(arriving){const cellSize=root.clientWidth/S.boardSize;span.style.setProperty("--move-x",(S.lastMoveFrom[1]-c)*cellSize+"px");span.style.setProperty("--move-y",(S.lastMoveFrom[0]-r)*cellSize+"px");}span.src="./assets/pieces/"+p.color+"/"+symbols[p.type]+".svg";span.alt=p.type+" "+p.color;el.append(span);}el.addEventListener("click",()=>clickCell(r,c));root.append(el);}S.lastMoveFrom=null;}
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
 const result=playOn(S.board,from,to,promotion),p=result.piece;S.lastMove=to;marksAudio(result.captured?"capture":"move");if(S.puzzleActive){S.puzzleActive=false;S.over=true;S.winReason="Puzzle solved";S.xp+=15;save();toast("Puzzle solved · +15 XP");marksAudio("win");status();return;}S.board=result.board;S.moves.push(p.type+" "+String.fromCharCode(65+from[1])+(S.boardSize-1-from[0])+" → "+String.fromCharCode(65+to[1])+(S.boardSize-1-to[0])+(result.captured?" × "+result.captured.type:"")+(isCrownEscape?" · Crown Escape":""));S.selected=null;S.legal=[];const winReason=evaluateWin(S.board,p.color,result.captured);if(winReason){S.over=true;S.winReason=winReason;finish(p.color,winReason);}else S.turn=other(p.color);status();if(S.mode==="bot"&&!S.over&&S.turn==="blue")setTimeout(botMove,350);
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
function botMove(){if(S.over||S.turn!=="blue")return;let moves=allMoves(S.board,"blue");const ca=crownAt(S.board,"blue");if(ca&&allMoves(S.board,"red").some(m=>m.to[0]===ca[0]&&m.to[1]===ca[1])){const cm=legal(S.board,ca[0],ca[1]);if(cm.length)moves=moves.filter(m=>m.from[0]===ca[0]&&m.from[1]===ca[1]);}if(!moves.length){S.over=true;status();return;}const level=thisLevel(S.level),mistakeChance=Math.max(.03,.48-(level-1)*.05);if(Math.random()<mistakeChance){const random=moves[Math.floor(Math.random()*moves.length)];move(random.from,random.to,false,isPromotionMove(S.board[random.from[0]][random.from[1]],random.to)?"strider":null);return;}const noise=(11-level)*4.5;let best=moves[0],high=-1e9;for(const m of moves){const botPiece=S.board[m.from[0]][m.from[1]],botPromotion=isPromotionMove(botPiece,m.to)?"strider":null;const q=playOn(S.board,m.from,m.to,botPromotion);let score=q.captured?({crown:10000,guardian:8,bulwark:3,strider:6,weaver:5,spark:4}[q.captured.type]):0;score+=(m.to[0]-m.from[0])*.18;score+=(Math.random()-.5)*noise;if(level>=9&&!q.captured){const replies=allMoves(q.board,"red");let danger=0;for(const a of replies){const z=playOn(q.board,a.from,a.to);if(z.captured?.type==="crown")danger+=35;else if(z.captured)danger+=4;}score-=danger/Math.max(1,replies.length);}if(score>high){high=score;best=m;}}move(best.from,best.to,false,isPromotionMove(S.board[best.from[0]][best.from[1]],best.to)?"strider":null);}
function thisLevel(n){return Number(n);}
function show(view){["home-view","game-view","learn-view","academy-view","profile-view","settings-view"].forEach(id=>$(id)?.classList.toggle("hidden",id!==({play:"home-view",game:"game-view",learn:"learn-view",academy:"academy-view",profile:"profile-view",settings:"settings-view"}[view])));document.querySelectorAll("[data-view]").forEach(b=>b.classList.toggle("active",b.dataset.view===view));}
function startBot(level){S.puzzleActive=false;S.backgroundAt=null;S.boardSize=9;S.board=initial();S.winReason=null;S.didWin=false;S.selected=null;S.legal=[];S.turn="red";S.color="red";S.mode="bot";S.level=Number(level);S.moves=[];S.over=false;S.winReason=null;S.didWin=false;S.matchId=null;S.clock={red:600000,blue:600000,lastTick:Date.now()};S.reviewSaved=false;$("game-mode-label").textContent="BOT MATCH";$("game-title").textContent="Level "+level+" challenge";$("opponent-name").textContent="Level "+level+" Bot";$("opponent-rank").textContent=level==10?"Godmaster":level>=8?"Master rival":level>=5?"Expert rival":"Practice rival";show("game");status();}
function toast(msg){const t=$("toast");t.textContent=msg;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2500);}
function rank(xp){return ranks.slice().reverse().find(x=>xp>=x[1])||ranks[0];}
function save(){try{localStorage.setItem("marks-xp",String(S.xp));}catch{}profile();}
function profile(){const r=rank(S.xp),next=ranks.find(x=>x[1]>S.xp);$("profile-name").textContent=S.username||S.user?.user_metadata?.display_name||S.user?.email?.split("@")[0]||"Guest player";$("profile-rank").textContent=r[0]+" · Level "+(Math.floor(S.xp/100)+1);$("profile-xp").textContent=S.xp;$("player-xp").textContent=S.xp+" XP · "+r[0];if($("player-display-name"))$("player-display-name").textContent=S.username||S.user?.user_metadata?.display_name||"You";$("xp-progress").style.width=next?((S.xp-r[1])/(next[1]-r[1])*100)+"%":"100%";$("xp-next").textContent=next?(next[1]-S.xp)+" XP until "+next[0]+".":"You reached Godmaster.";}
function account(){ $("account-label").textContent=S.username||S.user?.user_metadata?.display_name||S.user?.email?.split("@")[0]||"Guest";$("auth-open").textContent=S.user?"Sign out":"Sign in";profile();}
async function authSubmit(){if(!sb){$("auth-message").textContent="Add your Supabase URL and anon key in app.js first.";return;}const email=$("auth-email").value,password=$("auth-password").value;const res=S.auth==="signup"?await sb.auth.signUp({email,password}):await sb.auth.signInWithPassword({email,password});if(res.error){$("auth-message").textContent=res.error.message;return;}if(S.auth==="signup"&&!res.data.session){$("auth-message").textContent="Check your email to confirm your account.";return;}S.user=res.data.user;$("auth-dialog").close();account();toast("Signed in.");}
async function online(){
 if(!sb){toast("Add Supabase project URL and anon key in app.js.");return;}
 if(!S.user){$("auth-dialog").showModal();toast("Sign in before finding an opponent.");return;}
 $("play-online").disabled=true;$("play-online").textContent="Finding match…";
 const {data,error}=await sb.rpc("find_or_create_marks_match");
 if(error){$("play-online").disabled=false;$("play-online").textContent="Find an opponent";toast(error.message);return;}
 const m=data?.[0];if(!m){toast("Could not create a match.");return;}
 S.backgroundAt=null;S.clock=null;S.matchId=m.match_id;S.color=m.player_color;S.mode="online";S.boardSize=9;S.board=Array.from({length:9},()=>Array(9).fill(null));S.turn="red";S.moves=[];S.over=false;S.winReason=null;S.didWin=false;S.onlineXpAwarded=false;
 $("game-mode-label").textContent="ONLINE MATCH";$("game-title").textContent="Finding opponent";$("opponent-name").textContent="Waiting for another player…";$("opponent-rank").textContent="Online";$("play-online").disabled=false;$("play-online").textContent="Find an opponent";show("game");status();listen();
}
function listen(){
 startDisconnectChecks();
 if(S.channel)sb.removeChannel(S.channel);
 S.channel=sb.channel("marks-"+S.matchId).on("postgres_changes",{event:"UPDATE",schema:"public",table:"marks_matches",filter:"id=eq."+S.matchId},payload=>applyMatch(payload.new)).subscribe();
 sb.from("marks_matches").select("*").eq("id",S.matchId).single().then(({data,error})=>{if(error){toast(error.message);return;}if(data)applyMatch(data);});
}
function applyMatch(row){
 if(!row)return;
 if(row.status==="finished"&&row.state?.board?.length){S.boardSize=row.state.board.length;S.board=row.state.board;S.turn=row.state.turn;S.moves=row.state.moves||[];S.over=true;S.winReason=row.state?.win_reason||"Disconnect";S.didWin=row.winner_id===S.user?.id;if(S.didWin&&!S.onlineXpAwarded){S.onlineXpAwarded=true;S.xp+=40;save();toast("Victory! +40 XP");}saveOnlineReview(row);status();return;}
 if(row.status==="waiting"){$("game-title").textContent="Waiting for opponent";$("opponent-name").textContent="Searching for a player…";$("status-title").textContent="Matchmaking";$("status-description").textContent="Keep this screen open. Your match starts when another player joins.";return;}
 if(row.state?.board?.length){const remoteMoves=row.state.moves||[];const latestMove=remoteMoves[remoteMoves.length-1];if(latestMove&&latestMove!==S.moves[S.moves.length-1]){const coords=latestMove.match(/([A-I])([1-9]) → ([A-I])([1-9])/);if(coords){S.lastMoveFrom=[9-Number(coords[2]),coords[1].charCodeAt(0)-65];S.lastMove=[9-Number(coords[4]),coords[3].charCodeAt(0)-65];}}S.boardSize=row.state.board.length;S.board=row.state.board;S.turn=row.state.turn;S.moves=remoteMoves;S.over=row.status==="finished";S.winReason=row.state?.win_reason||null;S.didWin=row.winner_id===S.user.id;$("game-title").textContent="Live match";$("opponent-name").textContent="Online opponent";$("opponent-rank").textContent="Marks player";if(S.over){$("status-description").textContent=(row.winner_id===S.user.id?"You won by ":"Match ended by ")+(S.winReason||"a winning condition")+".";if(row.winner_id===S.user.id&&!S.onlineXpAwarded){S.onlineXpAwarded=true;S.xp+=40;save();toast("Victory! +40 XP");}saveOnlineReview(row);}status();}
}
function init(){S.boardSize=9;setInterval(tickClock,200);const versionLabel=$("app-version");if(versionLabel)versionLabel.textContent=APP_VERSION;document.addEventListener("dblclick",e=>e.preventDefault(),{passive:false});document.addEventListener("gesturestart",e=>e.preventDefault(),{passive:false});let lastTouchEnd=0;document.addEventListener("touchend",e=>{const now=Date.now();if(now-lastTouchEnd<=320)e.preventDefault();lastTouchEnd=now;},{passive:false});try{S.xp=Number(localStorage.getItem("marks-xp")||0);S.username=localStorage.getItem("marks-username")||"";S.boardTheme=localStorage.getItem("marks-board-theme")||"classic";}catch{}const christmasToggle=$("christmas-theme-toggle");if(christmasToggle)christmasToggle.checked=localStorage.getItem("marks-christmas-theme")==="on";applyTheme();$("username-setting").value=S.username;$("board-theme").value=S.boardTheme;profile();const mini=$("mini-board"),demo=initial();for(let r=0;r<9;r++)for(let c=0;c<9;c++){const el=document.createElement("div");el.className="mini-cell "+((r+c)%2?"dark":"light");if(demo[r][c]){const im=document.createElement("img");im.src="./assets/pieces/"+demo[r][c].color+"/"+symbols[demo[r][c].type]+".svg";im.alt=demo[r][c].type;im.className="mini-piece "+(demo[r][c].color==="red"?"red-piece":"blue-piece");el.append(im);}mini.append(el);}document.querySelectorAll("[data-view]").forEach(b=>b.onclick=()=>show(b.dataset.view));$("play-bot").onclick=()=>$("bot-dialog").showModal();$("learn-play").onclick=()=>$("bot-dialog").showModal();$("start-bot").onclick=e=>{e.preventDefault();$("bot-dialog").close();startBot($("bot-level").value);};$("confirm-promotion").onclick=()=>{if(!pendingPromotion)return;const choice=$("promotion-type").value,pending=pendingPromotion;pendingPromotion=null;$("promotion-dialog").close();move(pending.from,pending.to,pending.online,choice);};$("promotion-dialog").addEventListener("cancel",()=>{pendingPromotion=null;});$("play-online").onclick=online;$("back-home").onclick=()=>show("play");$("resign-match").onclick=()=>{if(confirm("Resign this match?")){S.over=true;status();toast("You resigned.");}};$("auth-open").onclick=async()=>{if(S.user){await sb?.auth.signOut();S.user=null;if(S.channel){sb?.removeChannel(S.channel);S.channel=null;}account();}else $("auth-dialog").showModal();};$("auth-form").onsubmit=e=>{e.preventDefault();authSubmit();};$("auth-toggle").onclick=()=>{S.auth=S.auth==="signin"?"signup":"signin";$("auth-title").textContent=S.auth==="signup"?"Create your account.":"Welcome back.";$("auth-submit").textContent=S.auth==="signup"?"Sign up":"Sign in";$("auth-toggle").textContent=S.auth==="signup"?"Already have an account? Sign in":"Need an account? Sign up";};$("save-settings").onclick=()=>{S.username=$("username-setting").value.trim().slice(0,20);S.boardTheme=$("board-theme").value;try{localStorage.setItem("marks-username",S.username);localStorage.setItem("marks-board-theme",S.boardTheme);localStorage.setItem("marks-christmas-theme",$("christmas-theme-toggle")?.checked?"on":"off");}catch{}applyTheme();account();$("settings-message").textContent="Saved. Your display name, board style, and seasonal theme are active.";toast("Settings saved.");};$("board-theme").onchange=()=>{S.boardTheme=$("board-theme").value;applyTheme();};$("christmas-theme-toggle")?.addEventListener("change",()=>{applyTheme();$("settings-message").textContent="Christmas theme preview updated. Save settings to keep it.";});if(sb)sb.auth.getSession().then(async({data})=>{S.user=data.session?.user||null;account();await restoreActiveGame();});else {account();restoreActiveGame();}document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden")markAppAway();else handleAppReturn();});window.addEventListener("pagehide",markAppAway);window.addEventListener("pageshow",handleAppReturn);if("serviceWorker"in navigator)addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));}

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

function applyTheme(){const themes={classic:["#dce5d4","#788e7b"],ocean:["#d9e9ed","#547f91"],violet:["#e4dff0","#81739c"],slate:["#d6dbe0","#727d8b"],sand:["#eee1c7","#b59b72"],christmas:["#f2e1c9","#276447"]};const seasonal=$("christmas-theme-toggle")?$("christmas-theme-toggle").checked:localStorage.getItem("marks-christmas-theme")==="on";const t=seasonal?themes.christmas:(themes[S.boardTheme]||themes.classic);document.documentElement.style.setProperty("--tile1",t[0]);document.documentElement.style.setProperty("--tile2",t[1]);document.body.dataset.boardTheme=S.boardTheme;document.body.dataset.christmas=seasonal?"on":"off";const preview=$("theme-preview");if(preview)preview.style.setProperty("--preview-a",t[0]),preview.style.setProperty("--preview-b",t[1]);const toggle=$("christmas-theme-toggle");if(toggle)toggle.checked=seasonal;}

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
async function checkMarksReleaseGate(startup=false){
 if(!sb)return;
 if(startup){
  const check=document.createElement("div");check.id="marks-release-check";check.className="marks-release-check";check.textContent="Checking version…";document.body.appendChild(check);
 }
 try{
  const request=sb.rpc("get_marks_release_gate");
  const result=await Promise.race([request,new Promise(resolve=>setTimeout(()=>resolve({error:new Error("Release check timed out")}),5000))]);
  if(result.error){if(startup)removeReleaseGateChecking();return;}
  const config=Array.isArray(result.data)?result.data[0]:result.data;
  if(config?.enabled&&compareMarksVersions(APP_VERSION,config.minimum_version)<0){
   removeReleaseGateChecking();
   showMarksUpdateGate(config.message);
   return;
  }
  if(startup)removeReleaseGateChecking();
 }catch(error){if(startup)removeReleaseGateChecking();console.warn("Marks release check unavailable:",error);}
}

checkMarksReleaseGate(true);
setInterval(()=>checkMarksReleaseGate(false),60000);
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")checkMarksReleaseGate(false);});
init();
initAcademy();