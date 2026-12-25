/* NPCs — conversas, reputação e serviços. Usa só os sistemas que o jogo já tem (mochila, moedas, poções, forja, guilda, mapa). */
'use strict';
let npcAtual='',npcNo='inicio',npcTexto='';
const npcServicos={};   /* extensão para outros módulos: TigerNPC.registrarServico */
const npcHoje=()=>new Date().toDateString();
const npcUmaVez=(e,k)=>{const d=npcHoje();if(e.flags[k]===d)return false;e.flags[k]=d;return true};
const npcPrecoPocao=e=>Math.max(8,Math.round((20+S.lv*3)*(e.rel>=60?.7:e.rel>=30?.85:e.rel<=-25?1.3:1)));
const npcPrecoCura=e=>e.rel>=60?0:Math.max(5,Math.round((8+S.lv*2)*(e.rel>=30?.6:1)));
const npcValor=()=>2+Math.floor(S.lv/5);
function npcFalaContextual(n,e){
  const r=npcRelogio(),ev=npcEvento();
  if(n.cat==='servico'&&S.hp<hpM()*.5)return'Você está ferido! Sente aqui antes de qualquer coisa.';
  if(ev==='alerta')return n.cat==='guarda'?'Alerta no reino. Fique atento e não saia sem poções.':'Ouviu o sino? Monstros rondando.';
  if(ev==='chuva')return'Essa chuva não para...';
  if(ev==='festival')return'Festival! Hoje até os rabugentos saem de casa.';
  if(S.chefes>(e.flags.chefes||0)){e.flags.chefes=S.chefes;if(e.vistos>1)return'Dizem que você derrubou um chefe. A praça não fala de outra coisa.'}
  if(S.lv>(e.flags.lv||S.lv)){e.flags.lv=S.lv;return`Nível ${S.lv}? Você está diferente.`}
  e.flags.lv=S.lv;
  if(e.vistos<=1)return`Meu nome é ${n.nome}. ${NPC_PERSONALIDADES[n.pers].ola}`;
  const porHora=['Bom dia.','Boa tarde.','Boa noite.','A essa hora acordado?'][r.p];
  return porHora+' '+n.falas[e.vistos%n.falas.length]}
function npcAbrir(id){const n=npcPorId(id);if(!n)return;const e=npcEstado(id);npcAtual=id;npcNo='inicio';
  if(npcUmaVez(e,'oi'))npcMudaRel(id,n.pers==='hostil'?1:2);
  e.vistos++;npcTexto=npcFalaContextual(n,e)}
/* opções compatíveis com a função de cada categoria */
function npcOpcoesServico(n,e){
  const o=[];
  if(n.cat==='comerciante'){const p=npcPrecoPocao(e);o.push(['comprar',`🧪 Comprar 1 poção (${p} 🪙)`,S.coins<p]);for(const[m,q]of Object.entries(S.inv).filter(x=>x[1]>0).slice(0,6))o.push(['vender:'+m,`📦 Vender ${h(m)} (tem ${q}) +${npcValor()} 🪙`])}
  if(n.cat==='ferreiro')o.push(['forja','⚒️ Abrir a forja'],['dica','🗡️ Avaliar meu equipamento']);
  if(n.cat==='guarda')o.push(['regiao','🛡️ Informações sobre o perigo'],['escolta',`✚ Pedir proteção (1x por dia)`,e.flags.escolta===npcHoje()]);
  if(n.cat==='informante')o.push(['intel',`🕵️ Comprar informação (${15+S.lv} 🪙)`,S.coins<15+S.lv]);
  if(n.cat==='servico'&&n.id==='celina'){const p=npcPrecoCura(e);o.push(['curar',`❤️ Curar ferimentos (${p?p+' 🪙':'grátis'})`,S.coins<p||S.hp>=hpM()])}
  if(n.id==='brisa')o.push(['guilda','📜 Ver o quadro da Guilda'],['onde','🔎 Onde está cada pessoa?']);
  if(n.cat==='viajante')o.push(['mapa','🗺️ Ver o mapa do reino'],['regiao','🧭 Contar sobre as regiões']);
  if(n.cat==='aldeao')o.push(['noticias','📰 Alguma novidade?']);
  if(n.cat==='evento')o.push(['festa',`🎁 Participar: ${NPC_EVENTOS[npcEvento()][1]}`,e.flags.festa===npcHoje()]);
  for(const[k,s]of Object.entries(npcServicos))if(s.categoria===n.cat||s.npc===n.id)o.push(['ext:'+k,h(s.rotulo)]);
  return o}
function npcProximaRegiao(){return[...D.areas].sort((a,b)=>Math.abs(a.l-S.lv)-Math.abs(b.l-S.lv))[0]}
function npcEscolher(op){
  const n=npcPorId(npcAtual);if(!n)return;const e=npcEstado(n.id),[k,arg]=op.split(/:(.*)/s);
  const fala=t=>npcTexto=t;
  if(k==='inicio'){npcNo='inicio';fala('Mais alguma coisa?')}
  else if(k==='historia'){const i=+arg||0;npcNo='hist:'+i;fala(n.historia[i]);if(npcUmaVez(e,'h'+i))npcMudaRel(n.id,2)}
  else if(k==='pergunta'){npcNo='pergunta';fala(n.escolha[0])}
  else if(k==='resp'){const r=n.escolha[+arg+1];if(!r)return;npcNo='inicio';fala(r[2]);if(npcUmaVez(e,'resp'))npcMudaRel(n.id,r[1]);e.flags.escolha=+arg}
  else if(k==='segredo'){if(e.rel<20)return;npcNo='inicio';fala((e.flags.escolha===0?'Você respondeu bem naquele dia. ':'')+n.segredo);
    if(!e.flags.segredo){e.flags.segredo=1;const m=30+S.lv*10;S.coins+=m;say(`✨ Conversa especial com ${n.nome}: +${m} moedas`)}}
  else if(k==='comprar'){const p=npcPrecoPocao(e);if(S.coins<p)return;S.coins-=p;S.pot++;fala('Negócio fechado.');if(npcUmaVez(e,'compra'))npcMudaRel(n.id,2)}
  else if(k==='vender'){if(!(S.inv[arg]>0))return;S.inv[arg]--;S.coins+=npcValor();fala(`Fico com 1 ${arg}.`)}
  else if(k==='forja'){A.ver('forja')}
  else if(k==='guilda'){A.ver('guilda')}
  else if(k==='mapa'){A.ver('mapa')}
  else if(k==='dica'){const sem=[S.w==null&&!S.gearEq.length&&'uma arma',S.a==null&&'uma armadura'].filter(Boolean);fala(sem.length?`Falta ${sem.join(' e ')}. Assim não dura.`:`Ataque ${atk()}, defesa ${def()}. Já vi piores.`)}
  else if(k==='regiao'){const a=npcProximaRegiao();fala(`Para o seu nível: ${a.n} (nível ${a.l}). Lá vivem ${a.k.slice(0,3).map(x=>D.mon[x].n).join(', ')}.`)}
  else if(k==='intel'){const p=15+S.lv;if(S.coins<p)return;S.coins-=p;const a=D.areas[(npcRelogio().dia+e.vistos)%D.areas.length],c=a.k.find(x=>D.mon[x].e);fala(`${a.n}, nível ${a.l}: dá ${a.res.slice(0,3).join(', ')}. ${c?'Quem manda lá é '+D.mon[c].n+'.':''}`)}
  else if(k==='escolta'){if(!npcUmaVez(e,'escolta'))return;if(e.rel<0)return fala('Proteção é para quem não me desrespeita.');S.pot++;S.hp=hpM();fala('Toma uma poção da guarda. Descanse um instante sob minha vigia.')}
  else if(k==='curar'){const p=npcPrecoCura(e);if(S.coins<p)return;S.coins-=p;S.hp=hpM();fala('Pronto. Como novo.')}
  else if(k==='onde'){fala(NPC_LISTA.filter(x=>x.id!==n.id&&x.cat!=='especial').map(x=>{const r=npcRotina(x);return r?`${x.nome}: ${npcNomeLocal(r.local)}`:''}).filter(Boolean).join(' · '))}
  else if(k==='noticias'){const o=NPC_LISTA.filter(x=>x.id!==n.id&&npcRotina(x)),x=o[(e.vistos+npcRelogio().h)%o.length];e.vistos++;fala(x?`${x.nome} está ${npcRotina(x).atividade} (${npcNomeLocal(npcRotina(x).local)}).`:'Nada de novo.')}
  else if(k==='festa'){if(!npcUmaVez(e,'festa'))return;const ev=npcEvento(),m=(ev==='festival'?25:ev==='feira'?15:8)*S.lv*(ev==='festival'&&e.rel>=30?2:1);S.coins+=m;npcMudaRel(n.id,3);fala(`Aqui está seu brinde: ${m} moedas!`)}
  else if(k==='ext'){const s=npcServicos[arg];if(s)fala(s.acao({npc:n.id,rel:e.rel})||'Feito.')}}
const npcNomeLocal=l=>({'':'Praça',castelo:'Pátio do castelo',loja:'Loja',ferraria:'Ferraria',guilda:'Guilda'}[l]??l);
