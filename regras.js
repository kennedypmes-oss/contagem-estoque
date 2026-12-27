const UN={UN:'un',KG:'kg',PC:'peça(s)'};
const r3=v=>Math.round(v*1000)/1000;
const fmt=v=>v.toLocaleString('pt-BR',{maximumFractionDigits:3});
function ler(txt,dec,campo){const v=String(txt==null?'':txt).trim();if(v==='')return{v:0};
 if(v.startsWith('-'))return{e:campo+': não pode ser negativo'};
 if(dec&&/^\d{1,3}\.\d{3}$/.test(v))return{e:campo+': "'+v+'" confunde. Use vírgula para quilo quebrado'};
 if(!(dec?/^\d+([.,]\d{1,3})?$/:/^\d+$/).test(v))return{e:campo+(dec?': use só número (ex.: 2,5)':': só número inteiro')};
 return{v:+v.replace(',','.')}}
// p: {un:base(UN|KG|PC|''), f:quanto vem no fardo/caixa em unidade base (0=não sei), w:kg por pacote (0=não sei)}
const temQuilo=p=>p.un==='KG'||p.tipo==='mp';
const temPacote=p=>p.un!=='KG'||p.tipo==='mp';
// converte o que foi contado para a unidade base; o que não der vira pendência
function converter(p,x){const un=p.un||'UN',fardo=x.por||p.f;let total=0;const pend=[];
 if(x.fardos){if(fardo)total+=x.fardos*fardo;else pend.push(fmt(x.fardos)+' fardo(s)/caixa(s)')}
 if(x.pacotes){if(un!=='KG')total+=x.pacotes;else if(p.w)total+=x.pacotes*p.w;else pend.push(fmt(x.pacotes)+' pacote(s)')}
 if(x.quilos){if(un==='KG')total+=x.quilos;else{const n=p.w?x.quilos/p.w:NaN;if(Math.abs(n-Math.round(n))<1e-6)total+=Math.round(n);else pend.push(fmt(x.quilos)+' kg')}}
 // vale o principal (fardo/caixa): sobra solta sem conversão fica registrada, mas fora do total
 const principal=pend.filter(t=>t.includes('fardo'));
 return{total:r3(total),pend:principal.length?principal:pend,un}}
function conferir(p,v,local,ja){
 const campos=[['fardos',false,'Fardos'],['pacotes',false,'Pacotes/unidades'],['quilos',true,'Quilos'],['por',p.un==='KG','Quanto vem no fardo']];
 if(['fardos','pacotes','quilos'].every(k=>String(v[k]||'').trim()===''))return{vazio:1};
 const x={};for(const[k,dec,nome]of campos){const r=ler(v[k],dec,nome);if(r.e)return r;x[k]=r.v}
 if(x.fardos&&String(v.por||'').trim()!==''&&!x.por)return{e:'Fardo diferente: diga quanto vem dentro, ou deixe em branco'};
 if(!x.fardos)x.por=0;
 const c=converter(p,x),av=[],teto=Math.max(c.un==='UN'?1000:100,10*(p.min||0));
 if(c.total>99999||x.fardos>999||x.pacotes>9999||x.quilos>9999)return{e:'Quantidade impossível. Confira o número'};
 if(!c.total&&!c.pend.length)av.push('Zero: não tem nenhum mesmo?');
 if(c.total>teto)av.push('Quantidade muito alta: '+fmt(c.total)+' '+UN[c.un]);
 if(x.por&&p.f&&x.por!==p.f)av.push('Fardo com '+fmt(x.por)+', o cadastro diz '+fmt(p.f));
 if(ja.some(y=>y.local===local&&['fardos','pacotes','quilos','por'].every(k=>(y[k]||0)===x[k])))av.push('Parece repetido: igual a um lançamento em '+local);
 return{x,av,...c}}
