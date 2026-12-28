'use strict';
const catalog = window.OBSCURA_CATALOG || [];
const byId = new Map(catalog.map(p=>[p.id,p]));
const fmt=new Intl.NumberFormat('es-ES',{style:'currency',currency:'EUR',maximumFractionDigits:2});
const category={ceramica:'Cerámica',prints:'Láminas',ediciones:'Ediciones',original:'Obra original'};
const status={archivo:'Vendida / agotada',disponible:'Disponible',consultar:'Consultar disponibilidad'};
const statusClass={archivo:'archive',disponible:'available',consultar:'consult'};
const $=s=>document.querySelector(s);
const el=(tag,cls,txt)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(txt!==undefined)a.textContent=txt;return a;};
let filter='available',current=null,cart={};
try { const stored=JSON.parse(localStorage.getItem('obscura-shop-cart-v1')||'{}');for(const [id,q] of Object.entries(stored)){const p=byId.get(id);if(p&&p.status!=='archivo'&&Number.isInteger(q)&&q>0)cart[id]=Math.min(q,p.max);}}catch{}
function persist(){try{localStorage.setItem('obscura-shop-cart-v1',JSON.stringify(cart));}catch{}$('#cart-badge').textContent=Object.values(cart).reduce((a,b)=>a+b,0);}
function normalized(v){return v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();}
function createCard(p){const card=el('button','card'+(p.status==='archivo'?' is-archive':''));card.type='button';card.dataset.id=p.id;card.setAttribute('aria-label','Ver '+p.title);
const art=el('div','art');const img=el('img');img.src=p.images[0].src;img.alt=p.images[0].alt;img.loading='lazy';img.decoding='async';art.append(img);
const info=el('div','info');info.append(el('span','category',category[p.category]));info.append(el('h2','',p.title));info.append(el('span','status '+statusClass[p.status],status[p.status]));
const bottom=el('div','card-bottom');bottom.append(el('strong','',p.status==='archivo'?'Archivo':fmt.format(p.price)));bottom.append(el('span','view','Ver obra →'));info.append(bottom);card.append(art,info);card.onclick=()=>openProduct(p);return card;}
function render(){const q=normalized($('#search').value.trim());const list=catalog.filter(p=>(filter==='all'||filter==='available'&&p.status!=='archivo'||filter==='archivo'&&p.status==='archivo'||p.category===filter)&&(!q||normalized(p.title+' '+p.description).includes(q)));$('#count').textContent=list.length+' '+(list.length===1?'obra':'obras');const grid=$('#grid');grid.replaceChildren();if(!list.length){grid.append(el('p','empty-grid','No hay obras que coincidan.'));return;}const frag=document.createDocumentFragment();list.forEach(p=>frag.append(createCard(p)));grid.append(frag);}
function setFilter(f){filter=f;for(const b of $('#categories').querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.filter===f));render();}
function openProduct(p){current=p;$('#product-title').textContent=p.title;$('#product-status').textContent=status[p.status];$('#product-status').className='status '+statusClass[p.status];$('#product-price').textContent=(p.status==='archivo'?'Precio de catálogo: ':'')+fmt.format(p.price);$('#product-variant').textContent=p.variant;$('#product-description').textContent=p.description;
const thumbs=$('#thumbs');thumbs.replaceChildren();function show(i){const m=p.images[i];$('#product-image').src=m.src;$('#product-image').alt=m.alt;[...thumbs.children].forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));}p.images.forEach((m,i)=>{const b=el('button');b.type='button';b.setAttribute('aria-label','Vista '+(i+1));const img=el('img');img.src=m.src;img.alt='';b.append(img);b.onclick=()=>show(i);thumbs.append(b);});show(0);thumbs.hidden=p.images.length<2;
const add=$('#add');add.hidden=p.status==='archivo';add.disabled=(cart[p.id]||0)>=p.max;add.textContent=add.disabled?'En tu selección':'Añadir a mi selección';$('#product-dialog').showModal();}
function change(id,delta){const p=byId.get(id);if(!p||p.status==='archivo')return;const q=Math.min(p.max,Math.max(0,(cart[id]||0)+delta));if(q)cart[id]=q;else delete cart[id];persist();renderCart();}
function renderCart(){const out=$('#cart-items');out.replaceChildren();let total=0;for(const [id,q] of Object.entries(cart)){const p=byId.get(id);if(!p)continue;total+=p.price*q;const line=el('div','cart-line');const img=el('img');img.src=p.images[0].src;img.alt=p.title;const d=el('div');d.append(el('strong','',p.title),el('small','',fmt.format(p.price)+(p.variant?' · '+p.variant:'')));const qty=el('div','qty');const minus=el('button','','−');minus.type='button';minus.setAttribute('aria-label','Reducir cantidad de '+p.title);minus.onclick=()=>change(id,-1);const plus=el('button','','+');plus.type='button';plus.setAttribute('aria-label','Aumentar cantidad de '+p.title);plus.disabled=q>=p.max;plus.onclick=()=>change(id,1);qty.append(minus,el('span','',String(q)),plus);d.append(qty);const right=el('div');right.append(el('strong','',fmt.format(p.price*q)));const remove=el('button','remove','Quitar');remove.type='button';remove.onclick=()=>change(id,-q);right.append(remove);line.append(img,d,right);out.append(line);}
const empty=!Object.keys(cart).length;$('#checkout').hidden=empty;$('#subtotal').textContent=fmt.format(total);if(empty)out.append(el('p','empty','Aún no has seleccionado ninguna obra.'));renderShipping();}
function shippingForCart(){
  const zone=$('#shipping-zone').value;
  const items=Object.entries(cart).map(([id,quantity])=>({product:byId.get(id),quantity})).filter(x=>x.product);
  return window.OBSCURA_SHIPPING.estimate(items,zone);
}
function renderShipping(){
  const api=window.OBSCURA_SHIPPING, zone=$('#shipping-zone').value, q=shippingForCart();
  const total=Object.entries(cart).reduce((sum,[id,n])=>sum+Math.round(byId.get(id).price*100)*n,0);
  const result=$('#shipping-estimate'), detail=$('#shipping-detail'), row=$('#estimated-total-row');
  if(!q||!q.complete){
    row.hidden=true;result.textContent=zone?'Presupuesto personalizado':'Por calcular';
    detail.textContent=zone?'Confirmaremos el importe con Correos para este destino o tipo de obra antes del pago.':'Elige tu destino para calcular el intervalo de precio.';
    return;
  }
  result.textContent=api.range(q.lo,q.hi);
  $('#estimated-total').textContent=api.range(total+q.lo,total+q.hi);
  row.hidden=false;
  detail.textContent=q.parcels.map(p=>p.count+' × '+p.label+' ('+(p.lo===1?'hasta 5':p.lo+'–'+p.hi)+' kg estimados por bulto; embalaje incluido como estimación)').join(' · ')+'. Se confirmará con las medidas y el peso reales.';
}
function requestText(){const method=$('#request-form').querySelector('input[name=payment]:checked').value;let total=0;const items=Object.entries(cart).map(([id,q])=>{const p=byId.get(id);total+=p.price*q;return q+' × '+p.title+(p.variant?' ('+p.variant+')':'')+' — '+fmt.format(p.price*q);});
const q=shippingForCart(), ship=q&&q.complete?window.OBSCURA_SHIPPING.range(q.lo,q.hi)+' (orientativo; por confirmar)':'Presupuesto personalizado';
return ['Hola, OBSCURA CORPORATION:','','Quisiera consultar disponibilidad y solicitar este pedido:','',''+items.join('\n'),'','Subtotal de catálogo: '+fmt.format(total)+' (impuestos aplicables incluidos; envío aparte).','Envío y embalaje (Correos): '+ship,'Zona de envío: '+$('#shipping-zone').selectedOptions[0].textContent,'Método de pago preferido: '+method,'Destino: '+($('#destination').value.trim()||'Por confirmar'),'Observaciones: '+($('#message').value.trim()||'Ninguna'),'','Gracias.'].join('\n');}
$('#categories').addEventListener('click',e=>{const b=e.target.closest('button[data-filter]');if(b)setFilter(b.dataset.filter);});$('#search').addEventListener('input',render);
$('#cart-open').onclick=()=>{renderCart();$('#cart-dialog').showModal();};$('#add').onclick=()=>{if(current){change(current.id,1);$('#product-dialog').close();$('#cart-dialog').showModal();}};
for(const d of document.querySelectorAll('dialog')){d.querySelector('.close').onclick=()=>d.close();d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();}});}
$('#request-form').onsubmit=e=>{e.preventDefault();return;const url='mailto:mmmartineznacho@gmail.com?subject='+encodeURIComponent('Solicitud de pedido — OBSCURA CORPORATION')+'&body='+encodeURIComponent(requestText());location.href=url;};
$('#copy-order').onclick=async()=>{try{await navigator.clipboard.writeText(requestText());$('#copy-status').textContent='Pedido copiado. Envíalo a mmmartineznacho@gmail.com.';}catch{$('#copy-status').textContent='No se pudo copiar. Utiliza el botón de correo.';}};
$('#shipping-zone').addEventListener('change',renderShipping);
persist();render();renderCart();
