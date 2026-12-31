// regra do "último preço pago", usada em Preços e cotações e em Encartes e ofertas (uma só, para não divergir)
// embalagem como vem na nota: [palavra, plural, artigo]
const PAL={UN:['unidade','unidades','a'],KG:['kg','kg','o'],CX:['caixa','caixas','a'],PC:['pacote','pacotes','o'],FD:['fardo','fardos','o'],BD:['balde','baldes','o'],SC:['saco','sacos','o'],DY:['display','displays','o'],GRF:['garrafa','garrafas','a'],FR:['frasco','frascos','o'],TP:['caixinha','caixinhas','a'],PT:['pote','potes','o'],BG:['bag','bags','o'],LT:['lata','latas','a'],GL:['galao','galoes','o'],BB:['bombona','bombonas','a'],RL:['rolo','rolos','o'],TB:['tablete','tabletes','o'],VD:['vidro','vidros','o'],ML:['milheiro','milheiros','o'],CT:['cento','centos','o'],BIS:['bisnaga','bisnagas','a'],SH:['sache','saches','o'],CN:['cento','centos','o']};
const pal=u=>PAL[u]||['embalagem','embalagens','a'];
let EB={p:{},f:{},d:{},t:{},n:{}},ORIG={};
// a tabela de embalagens usa o nome de origem, mesmo depois de o produto ser renomeado
const origem=n=>{let x=n;for(let i=0;i<5&&ORIG[x];i++)x=ORIG[x];return x};
const hk=s=>{let x=0;for(const c of s)x=(x*31+c.codePointAt(0))%1679616;return x.toString(36).padStart(4,'0')};
function lerEmb(s,novas){const [fs='',tb='',tam='']=String(s||'').split('~');EB={p:{},f:{},d:{},t:{},n:{}};const F=fs.split('|');
 tb.split(';').filter(Boolean).forEach(g=>{const [cab,l]=g.split(':'),[u,k]=cab.split(',');l.split(' ').forEach(x=>{const h=x.slice(0,4),r=x.slice(4);if(!r){EB.p[h]=[u,+k];return}const [i,d]=r.split('@');if(d)EB.d[h+F[i]+d]=[u,+k];else EB.f[h+F[i]]=[u,+k]})});
 tam.split(';').filter(Boolean).forEach(x=>{const [c,v]=x.split('=');EB.t[c]=v});
 (novas||[]).forEach(([p,f,u,k,d])=>{EB.n[hk(p)+f+d]=EB.n[hk(p)+f]=EB.n[hk(p)]=[u.replace(/^CX.*/,'CX').replace(/^(PCT|PC1|PA)$/,'PC').replace(/^UND$/,'UN'),k]})}
// unidade da nota e quanto vem nela; f e data afinam quando o fornecedor muda a embalagem
// na nota, "L" ou "LT" de produto com tamanho em litro é litro, não lata
function emb(p,f,d){const r=embNota(p,f,d);return r[0]==='LT'&&!/\blata\b/i.test(p.n)&&/\d\s?(ml|l)\b/i.test(p.n)?['UN',r[1]]:r}
function embNota(p,f,d){if(p.eb&&p.fd===1)return[p.eb,1];const h=hk(origem(p.n)),md=d?d.slice(5,7)+d.slice(8):'';return EB.n[h+f+d]||EB.d[h+f+md]||EB.n[h+f]||EB.f[h+f]||(!f&&EB.n[h])||EB.p[h]||[p.mu==='KG'?'KG':'UN',1]}
const noNome=p=>{const m=[...p.n.matchAll(/(\d+(?:,\d+)?)\s?(kg|g|ml|L)\b/gi)].pop();return m?m[1]+' '+m[2]:''};
const emKg=t=>{const m=String(t).match(/^([\d,]+)\s?(kg|g)$/i);return m?parseFloat(m[1].replace(',','.'))/(m[2].toLowerCase()==='g'?1000:1):0};
// palavra da embalagem contada: a do nome manda, depois a da última nota
function palavraDe(p){if(p.eb&&!(p.fd>1))return pal(p.eb);const t=p.n.toLowerCase(),a=[[/\bbalde\b/,'BD'],[/\blata\b/,'LT'],[/\bbisnaga\b/,'BIS'],[/\bsach/,'SH'],[/\bgarrafa\b|\bgf\b/,'GRF'],[/\bpet\b/,'UN'],[/\bpct\b|\bpacote\b/,'PC'],[/\bpote\b/,'PT'],[/\bbag\b/,'BG'],[/\bsaco\b/,'SC']].find(x=>x[0].test(t));
 if(a)return pal(a[1]);const [u,k]=emb(p);return k>1?pal('UN'):pal(u)}
const descEmb=(p,u,k)=>{const w=pal(u)[0];if(p.mu==='KG')return u==='KG'?'':`${w} de ${n(k)} kg`;if(k>1)return emKg(noNome(p))===k?`${w} de ${n(k)} kg`:`${w} com ${n(k)}`;const t=EB.t[hk(origem(p.n))+u]||noNome(p)||'';return t?`${w} de ${t}`:w};
function ultimo(p,pd){const l=p.c.filter(x=>x[4]&&x[5]===pd),c=l.sort((a,b)=>a[0]<b[0]?1:-1)[0];if(!c)return null;const u=l.filter(x=>x[0]===c[0]&&x[1]===c[1]),q=u.reduce((s,x)=>s+x[2],0);return [c[0],c[1],u.reduce((s,x)=>s+x[4]*x[2],0)/q,u[0][6]]}
// compra marcada 'K' na planilha: num produto contado por pacote, a quantidade e o preço estão em kg.
// Aqui não se divide pelo peso de novo; o peso do pacote só serve para voltar ao preço da nota.
function embL(p,x){const [u,k]=emb(p,x[1],x[0]);if(x[6]==='K'&&p.mu!=='KG'&&k===1){const t=tamNome(p.n)||(p.wk?{v:p.wk}:null);if(t)return[u==='UN'||u==='KG'?'PC':u,t.v]}return[u,k]}
// matéria-prima, frios e laticínios: por kg ou litro; o resto (embalagem, mercearia, bebidas, uso): por unidade
const PESO=/^(MP|CARNE|FRIOS|QUEIJO|MARGARINA|MANTEIGA|REQUEIJ[AÃ]O|LEITE),/i;
const tamNome=nome=>{const m=[...String(nome).matchAll(/(\d+(?:,\d+)?)\s?(kg|g|ml|L)\b/gi)].pop();if(!m)return null;const v=parseFloat(m[1].replace(',','.')),u=m[2].toLowerCase();return v?{v:u==='g'||u==='ml'?v/1000:v,m:u==='ml'||u==='l'?'L':'kg'}:null};
// último preço pago: "nota" é o preço como veio (na embalagem comprada) e "calc" o preço por kg, litro ou unidade.
// Nada é chutado: sem peso ou com a embalagem duvidosa, calc fica vazio e "aviso" diz o motivo.
function ultimoPago(p,pd){const l=ultimo(p,pd);if(!l)return null;const emKilo=l[3]==='K'&&p.mu!=='KG',[u,k]=embL(p,[l[0],l[1],0,0,0,0,l[3]]),w=pal(u),de=descEmb(p,u,k),base=l[2];
 const precos=p.c.filter(x=>x[4]).map(x=>x[4]*(x[6]==='K'&&p.mu!=='KG'?embL(p,x)[1]:1)).sort((a,b)=>a-b),meio=precos[precos.length>>1],fora=(a,b)=>a>b*4||b>a*4;
 let nota=base*k,rotulo=de&&de!==w[0]?w[0]+de.slice(w[0].length):w[0],calc=null,aviso='';
 const tam=tamNome(de)||tamNome(p.n)||(p.wk?{v:p.wk,m:'kg'}:null);
 if(p.mu==='KG')calc={v:base,m:'kg'};
 else if(emKilo){nota=base*k;rotulo=k===1?'kg':`${w[0]} de ${k<1?n(k*1000)+' g':n(k)+' kg'}`;calc=PESO.test(p.n)?{v:base,m:'kg'}:{v:nota,m:'un'}}
 else if(tam&&tam.m==='kg'&&tam.v>1&&k===tam.v){calc={v:PESO.test(p.n)?base:nota,m:PESO.test(p.n)?'kg':'un'}}// a compra foi lançada em kg
 else if(tam&&tam.v>1&&k===1&&fora(base,meio)&&!fora(base*tam.v,meio)){nota=base*tam.v;calc={v:PESO.test(p.n)?base:nota,m:PESO.test(p.n)?tam.m:'un'};rotulo=`${w[0]} de ${n(tam.v)} ${tam.m}`}
 else if(fora(base,meio))aviso='conferir a embalagem';
 else if(!PESO.test(p.n))calc={v:base,m:'un'};
 else if(tam)calc={v:base/tam.v,m:tam.m};
 else aviso='falta o peso';
 return{d:l[0],f:l[1],base,nota,rotulo,calc,aviso}}
// desenho igual nas duas telas: cálculo grande, preço da nota embaixo
// a embalagem aparece sempre; só se cala quando ela é a própria unidade da conta
// em destaque o valor como veio (nota ou oferta) e a embalagem; a nossa conta (conta) vai menor, em itálico
const mesma=(v,m,nota,rotulo)=>Math.abs(v-nota)<.005&&(rotulo===m||(m==='un'&&rotulo==='unidade'));
const partes=(nota,rotulo,v,m,aviso)=>({valor:rs(nota),emb:rotulo,conta:v==null||aviso||mesma(v,m,nota,rotulo)?'':rs(v)+'/'+m,aviso:aviso||''});
const pagoTexto=x=>partes(x.nota,x.rotulo,x.calc?x.calc.v:null,x.calc&&x.calc.m,x.calc?'':x.aviso);
// o que o vendedor mandou: preço por kg/L (matéria-prima e afins) ou por unidade, e a embalagem como veio. Sem peso ou quantidade, não calcula.
function calcOferta(nome,mu,emb_,tam,med,fardo,preco,de,obs){const q=+fardo||0,un=de==='fardo'?(q?preco/q:null):+preco;
 const t=+tam&&med&&med!=='un'?{v:med==='g'||med==='ml'?tam/1000:+tam,m:med==='ml'||med==='L'?'L':'kg'}:null,porKg=/pre[cç]o (por|do) (kg|quilo)/i.test(obs||'');
 const peso=PESO.test(nome)||mu==='KG',tc=t||(porKg?{v:1,m:'kg'}:null);
 let v=un,m='un',falta=un==null?'sem quantidade na caixa':'';
 if(peso){m=tc?tc.m:'kg';v=un!=null&&tc?un/tc.v:null;if(un!=null&&!tc)falta='sem peso'}
 const tamanho=t?(t.v<1?n(t.v*1000)+(t.m==='L'?' ml':' g'):n(t.v)+' '+t.m):'',nomeEmb=String(emb_||'').trim(),com=tamanho&&!/\d/.test(nomeEmb)?' de '+tamanho:'';
 const total=de==='fardo'?+preco:q>1?preco*q:+preco;
 const pacote=porKg&&!t?'preço do kg':q>1||de==='fardo'?`${nomeEmb||'caixa'}${q>1?' com '+n(q):''}${com}: ${rs(total)}`:`${nomeEmb||(peso?(t&&t.m==='kg'&&t.v>=10?'saco':'pacote'):'unidade')}${com}: ${rs(+preco)}`;
 const solta=/caixa|fardo/i.test(nomeEmb)?'':nomeEmb;
 const rotulo=porKg&&!t?'kg':de==='fardo'?`${/caixa|fardo|display/i.test(nomeEmb)?nomeEmb:'caixa'}${q>1?' com '+n(q):''}${tamanho&&!/\d/.test(solta?'':nomeEmb)?' de '+tamanho:''}`:`${solta||(peso?(t&&t.m==='kg'&&t.v>=10?'saco':'pacote'):'unidade')}${com}${q>1?`, ${solta?'caixa':nomeEmb||'caixa'} com ${n(q)}`:''}`;
 return{v,m,falta,tam:t,pacote,rotulo}}

