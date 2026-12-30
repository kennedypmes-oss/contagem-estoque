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
function emb(p,f,d){if(p.eb&&p.fd===1)return[p.eb,1];const h=hk(origem(p.n)),md=d?d.slice(5,7)+d.slice(8):'';return EB.n[h+f+d]||EB.d[h+f+md]||EB.n[h+f]||EB.f[h+f]||(!f&&EB.n[h])||EB.p[h]||[p.mu==='KG'?'KG':'UN',1]}
const noNome=p=>{const m=p.n.match(/(\d+(?:,\d+)?)\s?(kg|g|ml|L)\b/i);return m?m[1]+' '+m[2]:''};
const emKg=t=>{const m=String(t).match(/^([\d,]+)\s?(kg|g)$/i);return m?parseFloat(m[1].replace(',','.'))/(m[2].toLowerCase()==='g'?1000:1):0};
// palavra da embalagem contada: a do nome manda, depois a da última nota
function palavraDe(p){if(p.eb&&!(p.fd>1))return pal(p.eb);const t=p.n.toLowerCase(),a=[[/\bbalde\b/,'BD'],[/\blata\b/,'LT'],[/\bbisnaga\b/,'BIS'],[/\bsach/,'SH'],[/\bgarrafa\b|\bgf\b/,'GRF'],[/\bpet\b/,'UN'],[/\bpct\b|\bpacote\b/,'PC'],[/\bpote\b/,'PT'],[/\bbag\b/,'BG'],[/\bsaco\b/,'SC']].find(x=>x[0].test(t));
 if(a)return pal(a[1]);const [u,k]=emb(p);return k>1?pal('UN'):pal(u)}
const descEmb=(p,u,k)=>{const w=pal(u)[0];if(p.mu==='KG')return u==='KG'?'':`${w} de ${n(k)} kg`;if(k>1)return emKg(noNome(p))===k?`${w} de ${n(k)} kg`:`${w} com ${n(k)}`;const t=EB.t[hk(origem(p.n))+u]||noNome(p)||'';return t?`${w} de ${t}`:w};
function ultimo(p,pd){const l=p.c.filter(x=>x[4]&&x[5]===pd),c=l.sort((a,b)=>a[0]<b[0]?1:-1)[0];if(!c)return null;const u=l.filter(x=>x[0]===c[0]&&x[1]===c[1]),q=u.reduce((s,x)=>s+x[2],0);return [c[0],c[1],u.reduce((s,x)=>s+x[4]*x[2],0)/q]}
// preço na embalagem em que se compra; base = preço por unidade de estoque (kg ou un)
function ultimoPago(p,pd){const l=ultimo(p,pd);if(!l)return null;const [u,k]=emb(p,l[1],l[0]),w=pal(u),de=descEmb(p,u,k);
 // Ambev: o preco que interessa e o da unidade (a embalagem vai entre parenteses)
 const porUn=l[1]==='Ambev'&&p.mu==='UN';
 return{d:l[0],f:l[1],base:l[2],v:porUn?l[2]:l[2]*k,rotulo:porUn?`a unidade${k>1&&de?` (${de})`:''}`:`${w[2]} ${w[0]}${de&&de!==w[0]?de.slice(w[0].length):''}`}}
