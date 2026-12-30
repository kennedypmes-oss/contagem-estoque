// Rodar antes de publicar mudança em preco.js: node teste_preco.js
// Garante que compra guardada em kg (marca 'K') não é dividida pelo peso duas vezes.
const fs=require('fs'),assert=require('assert');
global.n=v=>String(v).replace('.',',');global.rs=v=>'R$ '+v.toFixed(2);
const {ultimoPago}=new Function(fs.readFileSync(__dirname+'/preco.js','utf8')+';return{ultimoPago}')();
const prod=(nome,situacao,preco,extra)=>({n:nome,mu:'UN',c:[['2026-01-10','F',10,'PC',preco,'C',situacao]],...extra});
const perto=(a,b)=>assert(Math.abs(a-b)<.01,`esperado ${b}, veio ${a}`);
perto(ultimoPago(prod('MP, Tempero, PCT 500 g','K',20),'C').calc.v,20);        // 20/kg continua 20/kg
perto(ultimoPago(prod('MP, Tempero, PCT 500 g','K',20),'C').nota,10);           // pacote de 500 g
perto(ultimoPago(prod('MARGARINA, Teste, 250 g','K',19),'C').calc.v,19);
perto(ultimoPago(prod('MP, Cobertura, 1,3 kg','K',100),'C').calc.v,100);
console.log('ok');
