/* Correos Paq Estándar: tarifa pública 2026, IVA incluido.
   Referencia: https://www.correos.es/es/es/tarifas
   Los pesos y el embalaje son hipótesis, no cotizaciones del transportista. */
(function(root){
  'use strict';
  const rates={peninsula:[1365,1710,2295,2781],baleares:[1540,2180,3490,4650]};
  const limits=[1,5,10,15];
  const money=(cents)=>new Intl.NumberFormat('es-ES',{style:'currency',currency:'EUR'}).format(cents/100);
  const range=(lo,hi)=>lo===hi?money(lo):money(lo)+' – '+money(hi);
  const chargeableWeight=(kg,l,w,h)=>Math.max(kg,l*w*h/6000);
  function rate(zone,kg){
    if(!rates[zone]||!Number.isFinite(kg)||kg<=0)return null;
    const i=limits.findIndex(n=>kg<=n);
    return i<0?null:rates[zone][i];
  }
  function estimate(items,zone){
    if(!rates[zone])return null;
    let prints=0,ceramics=0,originals=0,other=0;
    for(const {product,quantity} of items){
      if(product.category==='prints')prints+=quantity;
      else if(product.category==='ceramica')ceramics+=quantity;
      else if(product.category==='original')originals+=quantity;
      else other+=quantity;
    }
    const parcels=[];
    // Up to four unframed A4/A3 prints per rigid mailer; allow for actual packing weight.
    if(prints)parcels.push({count:Math.ceil(prints/4),lo:1,hi:5,pack:300,label:'láminas en embalaje rígido'});
    // Fragile works priced as separate parcels until the actual protective packing is measured.
    if(ceramics)parcels.push({count:ceramics,lo:5,hi:10,pack:600,label:'cerámica con protección'});
    if(originals)parcels.push({count:originals,lo:5,hi:15,pack:750,label:'obra original protegida'});
    let lo=0,hi=0;
    for(const p of parcels){lo+=p.count*(rate(zone,p.lo)+p.pack);hi+=p.count*(rate(zone,p.hi)+p.pack);}
    return {lo,hi,parcels,other,complete:other===0&&parcels.length>0};
  }
  const api={estimate,rate,chargeableWeight,money,range};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  if(root)root.OBSCURA_SHIPPING=api;
})(typeof window!=='undefined'?window:null);
