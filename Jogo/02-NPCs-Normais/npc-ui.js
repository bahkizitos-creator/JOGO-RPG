/* NPCs — visual, interface e ligação com o jogo. Carregado por último. */
'use strict';
const NPC_SPR=new Map();
function npcSprite(n,passo=0){const k=n.id+passo;let c=NPC_SPR.get(k);if(c)return c;
  c=Object.assign(document.createElement('canvas'),{width:20,height:30});const q=c.getContext('2d'),[pele,cab,roupa,det,chapeu]=n.visual;
  const R=(x,y,w,h,cor)=>{q.fillStyle=cor;q.fillRect(x,y,w,h)};
  R(6,23,3,6-(passo===1?1:0),'#2a2028');R(11,23,3,6-(passo===2?1:0),'#2a2028');
  R(4,13,12,11,'#160b12');R(5,14,10,9,roupa);R(3,14,2,7,roupa);R(15,14,2,7,roupa);R(3,21,2,2,pele);R(15,21,2,2,pele);R(5,19,10,2,det);
  R(4,3,12,11,'#160b12');R(5,5,10,8,pele);R(5,4,10,3,cab);R(4,6,2,6,cab);R(14,6,2,6,cab);R(7,8,2,2,'#201018');R(11,8,2,2,'#201018');R(8,11,4,1,n.pers==='engracado'||n.pers==='amigavel'?'#a83a3a':'#5a2a22');
  if(n.pers==='hostil'||n.pers==='desconfiado'){R(7,7,2,1,'#201018');R(11,7,2,1,'#201018')}
  const H={aba:()=>{R(2,4,16,2,det);R(6,1,8,3,det)},bone:()=>{R(5,2,10,3,det);R(13,4,5,1,det)},capuz:()=>{R(4,2,12,4,roupa);R(3,4,2,10,roupa);R(15,4,2,10,roupa)},elmo:()=>{R(4,2,12,4,det);R(4,6,2,5,det);R(14,6,2,5,det);R(9,0,2,3,'#c0262c')},veu:()=>{R(4,2,12,3,roupa);R(3,4,2,12,roupa);R(15,4,2,12,roupa);R(9,3,2,2,det)},faixa:()=>R(4,5,12,1,det),lenco:()=>{R(4,3,12,2,det);R(15,5,2,4,det)},flor:()=>{R(13,2,4,4,det);R(14,3,2,2,'#c0262c')},nada:()=>R(5,4,10,1,pele)};
  H[chapeu]?.();NPC_SPR.set(k,c);return c}
const npcRetrato=n=>`<img class="npc-retrato" src="${npcSprite(n).toDataURL()}" alt="${n.nome}">`;

/* ---------- cena ---------- */
let npcCena=[],npcCenaId='',npcPeriodoCena='';
const npcLocalAtual=()=>S.area==='Vale Sereno'?({patio:'castelo'}[sala]??sala):S.area;
const npcVisivel=(n,r)=>r&&!(n.cat==='especial'&&S.lv<5&&npcEstado(n.id).vistos===0&&npcRelogio().p===2);
function npcCriar(n,r,entrando){
  const est=npcEstado(n.id),local=r.local,L=NPC_LIMITE[local];
  let x=r.x,y=r.y;
  if(entrando){x=L?224:r.x-120;y=L?241:r.y}
  else if(est.local===local&&est.p===r.p&&est.x!=null){x=est.x;y=est.y}
  [x,y]=npcMaisProximoLivre(local,x,y);
  const e={tipo:'npc',morador:1,def:n,id:n.id,local,n:n.nome,a:'mor|'+n.id,x,y,casa:npcMaisProximoLivre(local,r.x,r.y),rota:[],dir:1,pausa:Date.now()+Math.random()*1500,atividade:r.atividade};
  if(entrando)e.rota=npcCaminho(local,x,y,...e.casa);
  return e}
function npcSalvarCena(){if(!S.n)return;for(const n of NPC_LISTA){const r=npcRotina(n),est=npcEstado(n.id),e=r&&npcCena.find(x=>x.id===n.id&&!x.saindo&&x.local===r.local);if(!r){est.atividade='ausente';continue}
  const mesmo=est.local===r.local&&est.p===r.p&&est.x!=null;est.local=r.local;est.p=r.p;est.atividade=r.atividade;est.x=Math.round(e?e.x:mesmo?est.x:r.x);est.y=Math.round(e?e.y:mesmo?est.y:r.y)}}
function npcPovoar(){const local=npcLocalAtual();npcCenaId=S.area+sala;npcPeriodoCena=npcRelogio().p+npcEvento();
  npcCena=NPC_LISTA.map(n=>{const r=npcRotina(n);return npcVisivel(n,r)&&r.local===local?npcCriar(n,r):null}).filter(Boolean);
  ents.push(...npcCena)}
/* quando o período ou o evento muda, quem vai embora caminha até a saída e quem chega entra andando */
function npcTrocaPeriodo(){const local=npcLocalAtual();npcPeriodoCena=npcRelogio().p+npcEvento();
  for(const n of NPC_LISTA){const r=npcRotina(n),aqui=npcVisivel(n,r)&&r.local===local,e=npcCena.find(x=>x.id===n.id);
    if(e&&!aqui){e.saindo=true;e.pausa=0;e.rota=npcCaminho(local,e.x,e.y,NPC_LIMITE[local]?224:e.x-200,NPC_LIMITE[local]?241:e.y)}
    else if(e){e.saindo=false;e.casa=npcMaisProximoLivre(local,r.x,r.y);e.atividade=r.atividade;e.rota=npcCaminho(local,e.x,e.y,...e.casa);e.pausa=0}
    else if(aqui){const novo=npcCriar(n,r,true);npcCena.push(novo);ents.push(novo)}}
  npcSalvarCena()}
let npcUltimoSave=0;
function npcTick(){
  if(!S.n||!S.birth||V==='nascimento')return;
  if(npcCenaId!==S.area+sala)return;
  if(npcPeriodoCena!==npcRelogio().p+npcEvento())npcTrocaPeriodo();
  if(!document.body.classList.contains('painel')&&!(E&&V==='luta')){
    const jog={x:GX,y:GY};for(const e of npcCena)npcPasso(e,npcCena,jog);
    for(const e of npcCena.filter(x=>x.sumiu)){npcCena.splice(npcCena.indexOf(e),1);const i=ents.indexOf(e);if(i>=0)ents.splice(i,1)}}
  if(Date.now()-npcUltimoSave>10000){npcUltimoSave=Date.now();npcSalvarCena()}} /* o jogo grava no próximo draw() ou ao sair; gravar aqui atrapalharia outra aba aberta */

const npcMontarBase=montar;montar=()=>{npcSalvarCena();npcCena=[];npcMontarBase();npcPovoar()};
const npcObjetoBase=objeto;
objeto=(e,x,z)=>{
  if(!e.morador)return npcObjetoBase(e,x,z);
  const vale=S.area==='Vale Sereno',k=(vale?1.13*(.65+(e.y-110)/300):z*1.25)*1.35,w=20*k,alt=30*k,pulo=e.andando?Math.abs(Math.sin(tique/5))*1.5:Math.sin(tique/30+e.x)*.6;
  oval(x,e.y,10*z,4*z,'rgba(0,0,0,.35)');g.save();g.translate(x,e.y-pulo);g.scale(e.dir,1);g.imageSmoothingEnabled=false;
  g.drawImage(npcSprite(e.def,e.andando?1+((tique/8|0)%2):0),-w/2,-alt,w,alt);g.restore();
  const perto1=Math.hypot(e.x-GX,e.y-GY)<80;
  if(e.balaoAte>Date.now()){g.font='bold 9px Georgia';const t=e.balao.length>44?e.balao.slice(0,42)+'…':e.balao,lw=g.measureText(t).width+12,bx=Math.max(lw/2+2,Math.min(446-lw/2,x)),by=e.y-alt-12;
    g.fillStyle='#f4ead0';g.fillRect(bx-lw/2,by-10,lw,15);g.fillRect(x-2,by+5,4,4);g.fillStyle='#201018';g.textAlign='center';g.fillText(t,bx,by+1)}
  else{const ic=NPC_CATEGORIAS[e.def.cat][0];texto(ic,x,e.y-alt-3,perto1?12:9);if(perto1){tag(e.n,x,e.y-alt-16)}}};
const npcQuadroExtra=()=>{ /* relógio, evento e chuva, desenhados sobre o mapa */
  npcTick();
  if(!cv.hidden&&!(E&&V==='luta')){const r=npcRelogio(),ev=npcEvento();g.save();
    if(S.area==='Vale Sereno'&&!sala||S.area!=='Vale Sereno'){const escuro=[0,0,.24,.36][r.p];if(escuro){g.fillStyle=`rgba(12,10,48,${escuro*.7})`;g.fillRect(0,0,448,251)}
      if(ev==='chuva'){g.strokeStyle='#bcd8ff77';g.lineWidth=1;g.beginPath();for(let i=0;i<60;i++){const x=(i*97+tique*4)%460,y=(i*53+tique*11)%251;g.moveTo(x,y);g.lineTo(x-3,y+8)}g.stroke()}}
    texto(`${['🌅','☀️','🌙','🌌'][r.p]} ${String(r.h).padStart(2,'0')}:${String(r.min).padStart(2,'0')} ${NPC_EVENTOS[ev][0]}`,224,44,10);g.restore()}
  requestAnimationFrame(npcQuadroExtra)};
requestAnimationFrame(npcQuadroExtra);

/* ---------- caixa de diálogo ---------- */
function npcView2(){
  const n=npcPorId(npcAtual);if(!n)return volta();const e=npcEstado(n.id),[ic,nivel]=npcNivel(e.rel),r=npcRotina(n);
  const O=(op,t,off)=>B('mop|'+op,t,off);let ops='';
  if(npcNo.startsWith('hist:')){const i=+npcNo.slice(5);ops=(i+1<n.historia.length?O('historia:'+(i+1),'… E depois?'):'')+O('inicio','↩ Voltar')}
  else if(npcNo==='pergunta')ops=[0,1].map(i=>O('resp:'+i,'💬 '+n.escolha[i+1][0])).join('');
  else ops=npcOpcoesServico(n,e).map(([op,t,off])=>O(op,t,off)).join('')+O('historia:0','📖 Conte sobre você')+O('pergunta','💭 Puxar conversa',e.flags.resp===npcHoje())+O('segredo',e.rel>=20?'✨ Conversa especial':'🔒 Conversa especial (relação 20)',e.rel<20)+O('sair','👋 Até mais');
  return`<div class="npc-dlg"><div class="npc-topo">${npcRetrato(n)}<div><h2>${n.nome}</h2><small>${NPC_CATEGORIAS[n.cat][0]} ${NPC_CATEGORIAS[n.cat][1]} · ${NPC_PERSONALIDADES[n.pers].n}${r?' · '+r.atividade:''}</small><div class="npc-rel">${ic} ${nivel} (${e.rel})<div class="bar"><i style="width:${(e.rel+100)/2}%"></i></div></div></div></div><p class="npc-fala">${h(npcTexto)}</p>${ops}</div>`}
T.morador=npcView2;
A.mor=id=>{npcAbrir(id);V='morador';const e=npcCena.find(x=>x.id===id);if(e){e.rota=[];e.pausa=Date.now()+3000;e.dir=GX<e.x?-1:1}};
A.mop=op=>{if(op==='sair'){menuAberto=false;V=S.area==='Vale Sereno'?'menu':'area'}else npcEscolher(op)};
T.moradores=()=>`<h2>👥 Moradores</h2><p><small>${NPC_EVENTOS[npcEvento()][0]} ${NPC_EVENTOS[npcEvento()][1]} · ${NPC_PERIODOS[npcRelogio().p]}</small></p>${NPC_LISTA.map(n=>{const e=npcEstado(n.id),r=npcRotina(n);if(n.cat==='especial'&&!e.vistos)return'<div class="box">❔ Alguém que só aparece à noite…</div>';return`<div class="box npc-topo">${npcRetrato(n)}<div><b>${n.nome}</b><br><small>${NPC_CATEGORIAS[n.cat][0]} ${NPC_CATEGORIAS[n.cat][1]} · ${npcNivel(e.rel).join(' ')}<br>📍 ${r?npcNomeLocal(r.local)+' — '+r.atividade:'ninguém sabe'}</small></div></div>`}).join('')}${volta()}`;
const npcMenuBase=T.menu;T.menu=()=>`<div class="menu-section"><h3>👥 NPCs</h3><div class="menu-grid">${B('ver|moradores','👥 <b>Moradores</b><small>Onde estão e sua relação</small>')}</div></div>`+npcMenuBase();
document.head.insertAdjacentHTML('beforeend',`<style>.npc-topo{display:flex;gap:10px;align-items:center}.npc-retrato{width:64px;height:96px;image-rendering:pixelated;border:2px solid var(--g);border-radius:8px;background:radial-gradient(#4a080b,#0b0707);flex:none}.npc-topo>div{flex:1;min-width:0}.npc-topo h2{margin:0}.npc-rel{font-size:12px;margin-top:4px}.npc-fala{border:3px double var(--g);border-radius:8px;background:#100a0a;padding:12px;min-height:48px;animation:npcentra .25s ease-out}.npc-dlg button{transition:transform .12s,filter .12s;animation:npcentra .2s ease-out}.npc-dlg button:active{transform:scale(.97);filter:brightness(1.3)}@keyframes npcentra{from{opacity:0;transform:translateY(6px)}}</style>`);

window.addEventListener('pagehide',()=>{npcSalvarCena();PlayerRepository.save()});

/* ---------- integração para os outros módulos ---------- */
window.TigerNPC={
  registrar(def){if(!def||!def.id||npcPorId(def.id)||!NPC_CATEGORIAS[def.cat]||!NPC_PERSONALIDADES[def.pers]||!Array.isArray(def.rotina))return false;NPC_LISTA.push(def);npcDono=null;npcCenaId='';cena='';return true},
  registrarServico(chave,{categoria,npc,rotulo,acao}){if(typeof acao!=='function')return false;npcServicos[chave]={categoria,npc,rotulo,acao};return true},
  emitirEvento(id,segundos=120){if(!NPC_EVENTOS[id])return false;npcEventoForcado={id,ate:Date.now()+segundos*1000};return true},
  relacao:id=>npcEstado(id)?.rel??0,
  mudarRelacao:npcMudaRel,
  listar:()=>NPC_LISTA.map(n=>({id:n.id,nome:n.nome,categoria:n.cat,rotina:npcRotina(n)}))
};
cena=''; /* força a remontagem da cena já com os moradores */
