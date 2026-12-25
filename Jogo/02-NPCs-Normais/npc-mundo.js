/* NPCs — relógio, rotinas, eventos, movimento (IA) e persistência. */
'use strict';
const NPC_PERIODOS=['manhã','tarde','noite','madrugada'];
/* Relógio do mundo: 1 minuto do jogo = 1 segundo real (um dia dura 24 min). Deriva do horário, então não se perde ao sair. */
function npcRelogio(t=Date.now()){const m=Math.floor(t/1000),h=Math.floor(m/60)%24;return{dia:Math.floor(m/1440),h,min:m%60,p:h>=6&&h<12?0:h>=12&&h<18?1:h>=18?2:3}}
const NPC_EVENTOS={normal:['☀️','Dia tranquilo'],feira:['🎪','Dia de feira'],festival:['🎉','Festival'],chuva:['🌧️','Chuva'],alerta:['🚨','Alerta de monstros']};
let npcEventoForcado=null,npcUltimoOla=0;
function npcEvento(){if(npcEventoForcado&&npcEventoForcado.ate>Date.now())return npcEventoForcado.id;return['normal','feira','normal','chuva','normal','festival','normal','alerta'][npcRelogio().dia%8]}

/* ---------- persistência: fica em S.npcs, dentro do save do jogo (backup, importação e nuvem incluídos) ---------- */
let npcDono=null;
function npcDados(){
  if(npcDono===S&&S.npcs)return S.npcs;
  const bruto=isObject(S.npcs)?S.npcs:{},m=isObject(bruto.m)?bruto.m:{},limpo={v:1,m:{}};
  for(const n of NPC_LISTA){const d=isObject(m[n.id])?m[n.id]:{},num=(v,a,b,p)=>Number.isFinite(v)?Math.max(a,Math.min(b,v)):p;
    limpo.m[n.id]={nome:n.nome,pers:n.pers,rel:num(d.rel,-100,100,0),flags:isObject(d.flags)?d.flags:{},x:num(d.x,0,1800,null),y:num(d.y,100,305,null),local:typeof d.local==='string'?d.local:null,atividade:typeof d.atividade==='string'?d.atividade:'',p:num(d.p,0,3,null),vistos:num(d.vistos,0,1e9,0)}}
  /* preserva dados de NPCs registrados por outros módulos */
  for(const k in m)if(!limpo.m[k])limpo.m[k]=m[k];
  S.npcs=limpo;npcDono=S;return limpo}
const npcEstado=id=>npcDados().m[id];
const npcPorId=id=>NPC_LISTA.find(n=>n.id===id);
function npcMudaRel(id,v){const e=npcEstado(id);if(!e)return 0;e.rel=Math.max(-100,Math.min(100,e.rel+v));return e.rel}
const npcNivel=r=>r<=-25?['💢','Hostil']:r<0?['😒','Desconfiança']:r<10?['🙂','Desconhecido']:r<30?['😊','Conhecido']:r<60?['🤝','Amigo']:['💛','Confidente'];

/* ---------- rotina ---------- */
function npcRotina(n){
  const p=npcRelogio().p,ev=npcEvento(),base=n.rotina[p];
  if(!base)return null;
  let[local,x,y,atividade]=base;
  const vila=local===''||local==='castelo';
  if(vila&&ev==='chuva'&&n.cat!=='guarda'){const abrigo={comerciante:'loja',ferreiro:'ferraria'}[n.cat]||'guilda';local=abrigo;x=70+NPC_LISTA.indexOf(n)*23%320;y=205+NPC_LISTA.indexOf(n)%3*14;atividade='fugindo da chuva'}
  else if(vila&&ev==='alerta'&&n.cat==='aldeao'){local='guilda';x=80+NPC_LISTA.indexOf(n)*41%300;y=215;atividade='escondido do alerta'}
  else if(ev==='festival'&&p<3&&n.cat!=='guarda'&&n.cat!=='especial'&&n.cat!=='viajante'){local='';x=90+NPC_LISTA.indexOf(n)*47%280;y=170+NPC_LISTA.indexOf(n)%4*18;atividade='curtindo o festival'}
  return{local,x,y,atividade,p}}

/* ---------- mapa de obstáculos e caminho (A*) das cenas da vila ---------- */
const NPC_CEL=8;
const NPC_PAREDES={ /* [x1,y1,x2,y2] medidos sobre os cenários */
  '':[[0,0,448,120],[0,128,82,160],[0,160,160,184],[0,184,44,224],[292,112,414,144],[292,162,372,192],[292,192,344,224],[408,184,448,224]],
  'castelo':[[0,0,448,166],[0,166,44,200],[420,166,448,200]],
  'loja':[[140,130,308,180]],'ferraria':[[180,148,296,200],[355,120,420,156],[0,0,448,165]],'guilda':[[0,0,448,163]]};
const NPC_LIMITE={'':[20,116,428,242],'castelo':[20,168,428,242],'loja':[20,165,428,242],'ferraria':[20,166,428,242],'guilda':[20,165,428,242]};
function npcLivre(local,x,y){const l=NPC_LIMITE[local];if(!l)return x>=20&&x<=1780&&y>=182&&y<=305;
  return x>=l[0]&&x<=l[2]&&y>=l[1]&&y<=l[3]&&!(NPC_PAREDES[local]||[]).some(([a,b,c,d])=>x>a&&x<c&&y>b&&y<d)}
function npcMaisProximoLivre(local,x,y){if(npcLivre(local,x,y))return[x,y];for(let r=NPC_CEL;r<300;r+=NPC_CEL)for(let i=0;i<16;i++){const a=i*Math.PI/8,nx=x+Math.cos(a)*r,ny=y+Math.sin(a)*r;if(npcLivre(local,nx,ny))return[nx,ny]}return[x,y]}
function npcCaminho(local,ax,ay,bx,by){
  [bx,by]=npcMaisProximoLivre(local,bx,by);
  if(!NPC_LIMITE[local])return[[bx,by]];
  const W=Math.ceil(448/NPC_CEL),key=(i,j)=>j*W+i,c=v=>Math.round(v/NPC_CEL);
  const[si,sj]=[c(ax),c(ay)],[ti,tj]=[c(bx),c(by)],aberto=[[0,si,sj]],custo=new Map([[key(si,sj),0]]),pai=new Map();
  while(aberto.length){let m=0;for(let k=1;k<aberto.length;k++)if(aberto[k][0]<aberto[m][0])m=k;const[,i,j]=aberto.splice(m,1)[0];
    if(i===ti&&j===tj){const r=[[bx,by]];let k=pai.get(key(i,j));while(k!=null&&k!==key(si,sj)){r.unshift([(k%W)*NPC_CEL,Math.floor(k/W)*NPC_CEL]);k=pai.get(k)}return r}
    for(const[di,dj]of[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const ni=i+di,nj=j+dj;
      if(!(ni===ti&&nj===tj)&&!npcLivre(local,ni*NPC_CEL,nj*NPC_CEL))continue;
      if(di&&dj&&!(npcLivre(local,ni*NPC_CEL,j*NPC_CEL)&&npcLivre(local,i*NPC_CEL,nj*NPC_CEL)))continue;
      const g2=custo.get(key(i,j))+(di&&dj?1.41:1),k=key(ni,nj);if(g2<(custo.get(k)??1e9)){custo.set(k,g2);pai.set(k,key(i,j));aberto.push([g2+Math.hypot(ti-ni,tj-nj),ni,nj])}}}
  return[]}

/* ---------- comportamento de um NPC em cena ---------- */
function npcFalar(e,texto,ms=2200){e.balao=texto;e.balaoAte=Date.now()+ms}
function npcPasso(e,outrosNpcs,jog){
  const t=Date.now(),n=e.def,pers=NPC_PERSONALIDADES[n.pers],local=e.local,dj=Math.hypot(e.x-jog.x,e.y-jog.y),est=npcEstado(n.id);
  e.andando=false;
  if(e.saindo&&!e.rota.length){e.sumiu=true;return}
  if(!e.saindo&&dj<pers.perto){
    e.dir=jog.x<e.x?-1:1;
    if(t>(e.cumprimento||0)&&t>npcUltimoOla){e.cumprimento=t+25000;npcUltimoOla=t+3000;npcFalar(e,est.rel>=30?pers.amigo:est.rel<=-25?'Você de novo não...':pers.ola)}
    /* hostil se afasta um pouco de quem chega perto demais */
    if(n.pers==='hostil'&&est.rel<10&&dj<28){const a=Math.atan2(e.y-jog.y,e.x-jog.x),nx=e.x+Math.cos(a)*1.2,ny=e.y+Math.sin(a)*.8;if(npcLivre(local,nx,ny)){e.x=nx;e.y=ny;e.andando=true}}
    return}
  if(t<(e.pausa||0))return;
  if(e.rota.length){
    const[tx,ty]=e.rota[0],dx=tx-e.x,dy=ty-e.y,d=Math.hypot(dx,dy),vel=pers.vel*(e.saindo||npcEvento()==='alerta'?1.6:1);
    const passo=Math.min(1,vel/(d||1));
    if(!npcLivre(local,e.x+dx*passo,e.y+dy*passo)){const gx=Math.round(e.x/NPC_CEL)*NPC_CEL,gy=Math.round(e.y/NPC_CEL)*NPC_CEL;if(npcLivre(local,gx,gy)){e.x=gx;e.y=gy}e.rota=[];e.pausa=t+600;return}
    if(d<=vel){e.x=tx;e.y=ty;e.rota.shift();if(!e.rota.length)e.pausa=t+1500+Math.random()*3500}
    else{e.x+=dx/d*vel;e.y+=dy/d*vel;e.andando=true;if(Math.abs(dx)>.2)e.dir=dx>0?1:-1}
    /* anti-travamento */
    if(t>(e.confere||0)){if(e.ant&&Math.hypot(e.x-e.ant[0],e.y-e.ant[1])<2){e.rota=[];[e.x,e.y]=npcMaisProximoLivre(local,e.x,e.y)}e.ant=[e.x,e.y];e.confere=t+2000}
    return}
  e.ant=null;
  /* conversa entre NPCs próximos */
  const amigo=outrosNpcs.find(o=>o!==e&&!o.saindo&&Math.hypot(o.x-e.x,o.y-e.y)<46);
  if(amigo&&t>(e.papo||0)){e.papo=t+18000;amigo.papo=t+18000;e.dir=amigo.x<e.x?-1:1;amigo.dir=-e.dir;amigo.rota=[];
    npcFalar(e,n.falas[Math.random()*n.falas.length|0],3200);e.pausa=t+5200;amigo.pausa=t+5200;
    setTimeout(()=>npcFalar(amigo,['Pois é!','Será?','Hahaha!','Nem me fale.','Sério?'][Math.random()*5|0],1800),3300);return}
  /* novo destino: ronda, visita a um vizinho ou volta pelo posto */
  let tx,ty;const r=Math.random();
  if(n.ronda&&NPC_LIMITE[local]){e.perna=((e.perna||0)+1)%4;[tx,ty]=[[60,230],[380,230],[320,175],[140,175]][e.perna]}
  else if(r<.18&&outrosNpcs.length>1){const o=outrosNpcs[Math.random()*outrosNpcs.length|0];tx=o.x+(o.x>e.x?-26:26);ty=o.y}
  else{tx=e.casa[0]+(Math.random()-.5)*130;ty=e.casa[1]+(Math.random()-.5)*55}
  e.rota=npcCaminho(local,e.x,e.y,tx,ty);if(!e.rota.length)e.pausa=t+1000}
