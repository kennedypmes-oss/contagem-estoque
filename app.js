// endereço da gravação (Google Apps Script), preenchido na instalação
const API=window.API_URL||'';
const LOCAIS=['Loja','Depósito','Câmara fria','Outros'],PADARIAS={C:'Cristóvão Colombo',S:'Soberana'};
const $=i=>document.getElementById(i);
const el=(t,txt,cls)=>{const e=document.createElement(t);if(txt!=null)e.textContent=txt;if(cls)e.className=cls;return e};
// nomes na tela sem acento, cedilha ou simbolos (o cadastro na planilha nao muda)
const lim=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/&/g,'e').replace(/[^A-Za-z0-9 .,:;|()%+\/-]/g,'');
const norm=s=>lim(s).toLowerCase().replace(/(\d),(\d)/g,'$1.$2');
const slug=s=>norm(s).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const ler_loja=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}};
let semEspaco=false;
const gravar=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){semEspaco=true}};
const id=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,9);
const aviso=t=>{$('st').textContent=t;$('st').hidden=!t};
async function api(corpo){const r=await fetch(API,{method:'POST',body:JSON.stringify(corpo),signal:AbortSignal.timeout(30000)});const j=await r.json();if(!j.ok){const e=new Error(j.erro||'Erro');e.doServidor=1;throw e}return j}
const botao=(t,f,cls)=>{const b=el('button',t,cls);b.type='button';b.onclick=f;return b};
function chips(box,ops,sel,fn){box.textContent='';ops.forEach(([v,r])=>box.append(botao(r,()=>fn(v),v===sel?'on':'')))}

// ---- contagem ----
let token='',P=[],PR=new Map(),info=null,itens=[],dep='',atual=null,local='Loja',confirma='',pediu=0,todos=false,armado=0;
const chave=k=>k+':'+token;
const salvarItens=()=>gravar(chave('itens'),itens);
const vencido=()=>info&&Date.now()>info.contarAte;
const calc=x=>converter(PR.get(x.produto)||{un:'',f:0,w:0},x);
const de=n=>itens.filter(x=>x.produto===n);
function total(n){const s={},pend=[];de(n).forEach(x=>{const c=calc(x);s[c.un]=r3((s[c.un]||0)+c.total);pend.push(...c.pend)});
 return[...Object.entries(s).filter(([u,v])=>v||!pend.length).map(([u,v])=>fmt(v)+' '+UN[u]),...pend].join(' + ')}
const desc=x=>[x.fardos?(x.por?`${x.fardos} x ${fmt(x.por)} ${UN[(PR.get(x.produto)||{}).un||'UN']}`:`${x.fardos} fardo(s)/caixa(s)`):'',x.pacotes?`${x.pacotes} ${(PR.get(x.produto)||{}).un==='PC'?'peça(s)':'und'}`:'',x.quilos?`${fmt(x.quilos)} kg`:''].filter(Boolean).join(' + ')||'zero';
function linha(x,comNome){const d=el('div',null,'l'),t=el('div');if(comNome)t.append(el('div',lim(x.produto)));t.append(el('small',`${x.local}: ${desc(x)}`));
 d.append(t,botao('Apagar',()=>{itens=itens.filter(y=>y.id!==x.id);salvarItens();render()}));return d}
const grupos=()=>info.grupos.length?info.grupos:[];
function sub(){if(grupos().length>1)return grupos().map(g=>[g,(P.flatMap(p=>[...p.fz,...p.tp]).find(n=>slug(n)===g))||g]);
 const c={};P.forEach(p=>c[p.m]=(c[p.m]||0)+1);const v=Object.keys(c).filter(m=>c[m]>1&&m!=='Mais').sort((a,b)=>a.localeCompare(b));
 if(v.length&&Object.keys(c).some(m=>c[m]<2||m==='Mais'))v.push('Mais');return v.map(m=>[m,m])}
function noSub(p){if(!dep)return true;if(grupos().length>1)return[...p.fz,...p.tp].some(n=>slug(n)===dep);
 if(dep!=='Mais')return p.m===dep;return p.m==='Mais'||P.filter(x=>x.m===p.m).length<2}
function deps(){const s=sub();$('marcas').hidden=!s.length;chips($('marcas'),[['','Todas'],...s.map(([v,r])=>[v,lim(r)])],dep,v=>{dep=v;todos=false;deps();lista()})}
function lista(){const w=norm($('q').value).split(/\s+/).filter(Boolean),box=$('lista');box.textContent='';
 const achou=P.filter(p=>noSub(p)&&w.every(t=>norm(p.n).includes(t)));
 achou.slice(0,todos?achou.length:30).forEach(p=>{const b=botao(null,()=>abrir(p),'item');b.append(el('span',lim(p.n)));if(de(p.n).length)b.append(el('b',total(p.n)));box.append(b)});
 if(!todos&&achou.length>30)box.append(botao(`Mostrar os ${achou.length}`,()=>{todos=true;lista()}));
 if(!achou.length)box.append(el('p','Nada encontrado. Anote o nome no campo de problemas abaixo.','mut'))}
const locais=()=>chips($('locais'),LOCAIS.map(l=>[l,l]),local,v=>{local=v;locais();prev()});
// opções do produto: o que veio nas notas (sem elas, a unidade do cadastro)
const opcoesDe=p=>p.op||[[p.un==='KG'?'Quilo':p.un==='PC'?'Peça':'Und',1,p.un==='KG'?'q':'p']];
function ver(){const xs=[],av=new Set,p={...atual,f:0},zeros=[],pend=[];let total=0,un=atual.un||'UN';
 for(const[i,[rot,k,t]]of opcoesDe(atual).entries()){const v=$('o'+i).value.trim();if(v==='')continue;
  const r=conferir(p,t==='f'?{fardos:v,por:k?String(k).replace('.',','):''}:t==='q'?{quilos:v}:{pacotes:v},local,de(atual.n));
  if(r.e)return{e:rot+': '+r.e.replace(/^[^:]+: /,'')};
  if(!(r.x.fardos||r.x.pacotes||r.x.quilos)){zeros.push(r);continue}
  xs.push(r.x);total=r3(total+r.total);if(!k&&t==='f'&&atual.f)total=r3(total+r.x.fardos*atual.f);else pend.push(...r.pend);r.av.forEach(a=>av.add(a))}
 if(!xs.length){if(!zeros.length)return{vazio:1};return{xs:[zeros[0].x],av:zeros[0].av,total:0,un}}
 const teto=Math.max(un==='UN'?1000:100,10*(atual.min||0));if(total>teto&&![...av].some(a=>a.startsWith('Quantidade muito alta')))av.add('Quantidade muito alta: '+fmt(total)+' '+UN[un]);
 return{xs,av:[...av],total,un,pend}}
function prev(){if(!atual)return;const r=ver();confirma='';$('salvar').textContent='Salvar';
 [...$('opcoes').children].forEach((d,i)=>d.classList.toggle('on',+$('o'+i).value.replace(',','.')>0));
 $('prev').textContent=r.vazio?'':r.e?r.e:'Total: '+([r.total||!(r.pend||[]).length?fmt(r.total)+' '+UN[r.un]:'',...(r.pend||[])].filter(Boolean).join(' + '));
 const a=$('avisos');a.hidden=!(r.av&&r.av.length);a.textContent=a.hidden?'':r.av.join(' · ');$('salvar').disabled=!!(r.vazio||r.e)}
function opcoes(p){const box=$('opcoes');box.textContent='';opcoesDe(p).forEach(([rot,,t],i)=>{const d=el('div',null,'op'),c=el('div'),inp=el('input');
 inp.id='o'+i;inp.inputMode=t==='q'?'decimal':'numeric';inp.placeholder='0';inp.setAttribute('aria-label',lim(rot));inp.oninput=prev;
 const soma=n=>{const v=+inp.value.replace(',','.')||0;inp.value=String(r3(Math.max(0,v+n))).replace('.',',');prev()};
 const menos=botao('−',()=>soma(-1)),mais=botao('+',()=>soma(1));menos.setAttribute('aria-label','Menos '+lim(rot));mais.setAttribute('aria-label','Mais '+lim(rot));
 c.append(menos,inp,mais);d.append(el('b',rot),c);box.append(d)})}
function abrir(p){if(vencido())return render();atual=p;$('busca').hidden=true;$('form').hidden=false;$('nome').textContent=lim(p.n);
 $('info').textContent='Ponha quantos tem de cada. Pode misturar.';opcoes(p);locais();prev();render();scrollTo(0,0)}
function fechar(){atual=null;$('form').hidden=true;$('busca').hidden=false;$('q').value='';render()}
function travar(){document.body.style.pointerEvents='none';setTimeout(()=>document.body.style.pointerEvents='',200)}
function render(){if(!info)return;lista();
 const j=$('jaContado');j.textContent='';if(atual&&de(atual.n).length){j.append(el('p',`Já contado: ${total(atual.n)}. O novo lançamento soma.`));de(atual.n).forEach(x=>j.append(linha(x)))}
 const feitos=new Set(itens.map(x=>x.produto));$('tit').textContent=`Contados: ${feitos.size} de ${P.length}`;
 const r=$('resumo');r.textContent='';if(itens.length){r.append(el('b','Últimos lançamentos:'));[...itens].reverse().slice(0,10).forEach(x=>r.append(linha(x,true)))}
 $('totais').textContent=$('faltam').textContent='';$('enviar').disabled=!itens.length;desarmar();
 $('busca').hidden=!!atual||!!vencido();if(vencido()&&!atual)aviso('O prazo para contar acabou. Toque em "Enviar contagem".')}
function desarmar(){clearTimeout(armado);armado=0;$('enviar').textContent='Enviar contagem'}

// ---- envio: fica guardado no aparelho até o servidor confirmar ----
let enviando=false;
async function esvaziarFila(){if(enviando)return;enviando=true;let fila=ler_loja('fila',[]),erro='';
 for(const e of fila){try{await api({acao:'enviar',t:e.t,envio:e.envio});fila=ler_loja('fila',[]).filter(x=>x.envio.id!==e.envio.id);gravar('fila',fila);aviso('Contagem enviada. Obrigado, '+e.envio.quem+'!')}
  catch(x){if(x.doServidor)erro='Não foi aceito: '+x.message+' A contagem continua guardada neste aparelho.';else erro='Sem internet. A contagem está guardada e será enviada quando o sinal voltar. Deixe esta página aberta ou abra o link de novo.'}}
 enviando=false;if(erro)aviso(erro)}
addEventListener('online',esvaziarFila);setInterval(()=>{if(ler_loja('fila',[]).length)esvaziarFila()},30000);
$('enviar').onclick=()=>{const quem=$('quem').value.trim();if(!quem){aviso('Escreva seu nome antes de enviar.');$('quem').focus();scrollTo(0,0);return}
 if(!armado){const n=new Set(itens.map(x=>x.produto)).size;$('enviar').textContent=`Toque de novo para enviar (${n} produtos, faltam ${P.length-n})`;armado=setTimeout(desarmar,6000);pediu=Date.now();return}
 if(Date.now()-pediu<800)return;desarmar();
 const fila=ler_loja('fila',[]);fila.push({t:token,envio:{id:id(),quem,obs:$('nota').value.trim(),lancamentos:itens}});gravar('fila',fila);
 if(semEspaco){aviso('Não consegui guardar neste aparelho. Não feche a página e avise o responsável.');return}
 itens=[];salvarItens();$('nota').value='';fechar();aviso('Enviando…');scrollTo(0,0);esvaziarFila()};
$('salvar').onclick=()=>{const r=ver(),p=atual;if(!p||r.vazio||r.e)return;
 const c=r.av.join();if(c&&confirma!==c){confirma=c;pediu=Date.now();$('salvar').textContent='Conferi, salvar mesmo assim';return}
 if(c&&Date.now()-pediu<1000)return;
 r.xs.forEach(x=>itens.push({id:id(),em:new Date().toISOString(),produto:p.n,local,...x}));salvarItens();travar();fechar();
 if(semEspaco)aviso('Atenção: este aparelho não está guardando. Envie antes de fechar a página.')};
$('voltar').onclick=fechar;$('q').oninput=()=>{todos=false;lista()};
$('quem').oninput=()=>gravar('quem',$('quem').value);$('nota').oninput=()=>gravar(chave('nota'),$('nota').value);
$('final').onclick=()=>{const b=$('totais');if(b.textContent){b.textContent='';return}[...new Set(itens.map(x=>x.produto))].sort().forEach(n=>{const d=el('div',null,'l');d.append(el('span',lim(n)),el('b',total(n)));b.append(d)});if(!b.textContent)b.textContent='Nada contado ainda.'};
$('falta').onclick=()=>{const b=$('faltam');if(b.textContent){b.textContent='';return}const f=P.filter(p=>!de(p.n).length);f.forEach(p=>b.append(el('div',lim(p.n))));if(!f.length)b.textContent='Tudo contado.'};

function mostrar(dados){info=dados;P=dados.produtos;PR=new Map(P.map(p=>[p.n,p]));itens=ler_loja(chave('itens'),[]);
 $('conta').hidden=false;$('quem').value=ler_loja('quem','');$('nota').value=ler_loja(chave('nota'),'');
 aviso((PADARIAS[info.padaria]?'Padaria '+PADARIAS[info.padaria]+'. ':'')+'Pode contar. Prazo: até '+new Date(info.contarAte).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'})+'.');deps();render()}
async function abrirLink(){const guardado=ler_loja(chave('lista'),null);if(guardado)mostrar(guardado);
 try{const d=await api({acao:'lista',t:token});gravar(chave('lista'),d);if(!guardado||!guardado.produtos.some(p=>p.op))mostrar(d)}
 catch(x){if(x.doServidor){if(!guardado)aviso(x.message)}else if(!guardado)aviso('Sem internet. Abra este link uma primeira vez com internet.')}
 esvaziarFila()}

// ---- responsável: cria os links ----
let sel=[],catalogo=null,pad='';
async function entrar(){const senha=$('senha').value.trim();aviso('Conferindo…');
 try{catalogo=await api({acao:'grupos',senha});gravar('senha',senha);aviso('');$('pedeSenha').hidden=true;$('painel').hidden=false;escolha()}catch(x){aviso(x.doServidor?x.message:'Sem internet.')}}
function escolha(){const box=$('escolha');box.textContent='';box.append(el('b','Qual padaria?'));const wp=el('div',null,'marcar');
 [['C','Cristóvão Colombo'],['S','Soberana']].forEach(([k,n])=>wp.append(botao(n,()=>{pad=k;escolha()},pad===k?'on':'')));box.append(wp);[['Fornecedores',catalogo.fornecedores],['Tipos',catalogo.tipos]].forEach(([t,l])=>{box.append(el('b',t));const w=el('div',null,'marcar');
 l.forEach(([k,n,q])=>w.append(botao(`${lim(n)} (${q})`,()=>{sel=sel.includes(k)?sel.filter(x=>x!==k):[...sel,k];escolha()},sel.includes(k)?'on':'')));box.append(w)})}
$('entrar').onclick=entrar;
$('criar').onclick=async()=>{const horas=Number($('horas').value);if(!(horas>0&&horas<=72)){aviso('Horas: de 1 a 72.');return}if(!pad){aviso('Escolha a padaria.');return}$('criar').disabled=true;
 try{const r=await api({acao:'criar',senha:ler_loja('senha',''),grupos:sel,horas,padaria:pad});const url=location.origin+location.pathname+'#t='+r.t,box=$('novo');box.textContent='';
  const c=botao('Copiar link',()=>navigator.clipboard.writeText(url).then(()=>c.textContent='Copiado',()=>c.textContent='Copie o texto acima'));
  const z=el('a','Mandar pelo WhatsApp');z.href='https://wa.me/?text='+encodeURIComponent('Contagem de estoque '+PADARIAS[pad]+': '+url);z.target='_blank';z.rel='noopener';
  const a=el('p');a.append(z);box.append(el('p',url,'mut'),c,a);aviso('Link criado para a padaria '+PADARIAS[pad]+'.')}catch(x){aviso(x.doServidor?x.message:'Sem internet.')}
 $('criar').disabled=false};

function iniciar(){const h=location.hash.slice(1);
 if(!API){aviso('Falta ligar a planilha (instalação).');return}
 if(h.startsWith('t=')){token=h.slice(2);gravar('ultimo',token);abrirLink()}
 else if(h==='admin'){$('admin').hidden=false;$('barra').hidden=false;$('h1').textContent='Pedir contagem';document.title='Pedir contagem';aviso('');$('senha').value=ler_loja('senha','');if($('senha').value)entrar()}
 else if(ler_loja('ultimo','')){token=ler_loja('ultimo','');abrirLink()}
 else aviso('Abra pelo link de contagem que você recebeu.')}
addEventListener('hashchange',()=>location.reload());
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js');
iniciar();
