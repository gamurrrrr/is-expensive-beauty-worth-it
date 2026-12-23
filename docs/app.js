// This file fills in everything on the page that comes from the data.
// Each spot in index.html marked data-draw="name" is filled by the
// page.draw('name', ...) function below with the same name.

const FILES={summary:'summary',tiers:'tiers',types:'types',dupes:'dupes',products:'tableau_products'};
const loaded={}, drawings={};
let status='loading';
const page={
  data:id=>({status,data:loaded[id]||[]}),
  draw(name,fn){
    if(fn) drawings[name]=fn;
    if(status!=='loading') document.querySelectorAll(`[data-draw="${name}"]`).forEach(el=>drawings[name](el));
  },
};
const drawAll=()=>Object.keys(drawings).forEach(name=>page.draw(name));

// shared code starts
const WORD={'Pricey rates higher':'splurge','Maybe, could be luck':'toss-up','No clear difference':'save'};
const WHY={
  'splurge':'Buyers clearly rate the pricey ones higher.',
  'toss-up':'Pricey ones rate a bit higher, but it could be luck.',
  'save':"Buyers don't clearly prefer the pricey ones.",
};
const POPULAR=['Lipstick','Foundation','Blush','Mascara','Eyeliner','Face Serums','Moisturizers','Face Sunscreen'];
const money=v=>'$'+Math.round(+v), stars=v=>(+v).toFixed(2), signed=v=>((+v).toFixed(2)*1>0?'+':'')+(+(+v).toFixed(2)).toFixed(2).replace('-','−');
const by=(a,b)=>+b.rating-+a.rating;
let chosen='Lipstick';

// Empty a spot and hand back the rows it needs, or nothing if they are not here yet.
function begin(el,id){
  const s=page.data(id);
  el.replaceChildren();
  if(s.status==='ok') return s.data;
  if(s.status==='error') el.textContent='This part could not load. Try refreshing the page.';
  return null;
}
// Add an element with some text inside another one.
function add(parent,tag,cls,text){
  const n=document.createElement(tag);
  if(cls) n.className=cls;
  if(text!==undefined) n.textContent=text;
  parent.append(n);
  return n;
}
function addDrawing(parent,type){
  const holder=document.createElement('div');
  holder.innerHTML=drawing(type);           // only our own shapes, never product data
  parent.append(holder.firstChild);
}
const budgetBuys=(rows,type)=>rows.filter(r=>r.product_type===type&&r.price_tier==='Budget'&&+r.reviews>=100).sort(by);

function paint(){ document.querySelectorAll('.ss').forEach(el=>el.style.setProperty('--shade',shadeOf(chosen))); }
function choose(type,goUp){
  chosen=type; paint();
  ['chips','stage','palette','buysTitle','buys','scatter'].forEach(name=>page.draw(name));
  if(goUp) document.querySelector('.ss-stage')?.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});
}

// Headline numbers
const headline=(name,field,show)=>page.draw(name,el=>{
  const s=page.data('summary');
  el.textContent=s.status==='ok'&&s.data.length?show(+s.data[0][field]):'—';
});
headline('n','products',d3.format(','));
headline('clear','clear_types',String);
headline('types','types',String);
headline('blind','pricey_wins_percent',v=>Math.round(v)+'%');
headline('matched','with_a_match',String);
headline('checked','pricey_products_checked',String);

// Top of the page
page.draw('chips',el=>{
  const focused=el.contains(document.activeElement);
  el.replaceChildren();
  POPULAR.forEach(type=>{
    const b=add(el,'button','',type.replace('Face S','S'));
    b.type='button'; b.setAttribute('aria-pressed',type===chosen);
    b.onclick=()=>choose(type);
    if(focused&&type===chosen) b.focus();
  });
});
page.draw('stage',el=>{
  const types=begin(el,'types'); if(!types) return;
  const t=types.find(r=>r.product_type===chosen); if(!t) return;
  const word=WORD[t.verdict], pic=add(el,'div','ss-pic');
  addDrawing(pic,chosen);
  add(pic,'div','ss-stick '+word,word);
  const say=add(el,'div');
  add(say,'p','ss-type',chosen);
  add(say,'p','ss-why',WHY[word]);
  const vs=add(say,'div','ss-vs');
  [['Pricey','pricey'],['Budget','budget']].forEach(([label,k])=>{
    const c=add(vs,'div');
    add(c,'span','',label);
    add(c,'span','ss-num',stars(t[k+'_rating']));
    add(c,'span','',`stars, about ${money(t[k+'_price'])}`);
  });
  const best=budgetBuys(page.data('products').data,chosen)[0];
  if(best){
    const p=add(say,'p','ss-pick','Best rated budget buy: ');
    add(p,'b','',`${best.brand_name} ${best.product_name}`);
    p.append(`, ${money(best.price_usd)}, rated ${stars(best.rating)}`);
  }
});

// The palette of every product type
page.draw('palette',el=>{
  const focused=el.contains(document.activeElement), types=begin(el,'types'); if(!types) return;
  [['splurge','Buyers clearly rate the pricey ones higher.'],['toss-up','Pricey ones rate a bit higher, but it could be luck.'],['save','No clear difference, so keep your money.']].forEach(([word,line])=>{
    const rows=types.filter(r=>WORD[r.verdict]===word).sort((a,b)=>b.rating_gap-a.rating_gap); if(!rows.length) return;
    const tray=add(el,'div','ss-tray');
    add(tray,'h3','',`${word[0].toUpperCase()+word.slice(1)} (${rows.length})`);
    add(tray,'p','',line);
    const pans=add(tray,'div','ss-pans');
    rows.forEach(r=>{
      const b=add(pans,'button','ss-pan'); b.type='button';
      b.style.setProperty('--pan',shadeOf(r.product_type));
      b.setAttribute('aria-pressed',r.product_type===chosen);
      add(b,'i','',signed(r.rating_gap));
      add(b,'span','',r.product_type);
      b.onclick=()=>choose(r.product_type,true);
      if(focused&&r.product_type===chosen) b.focus({preventScroll:true});
    });
  });
});

// A small box that follows the pointer on the charts
function tipFor(el){
  const tip=add(el,'div','ss-tip'); tip.hidden=true;
  return {
    show(x,y,title,lines){
      tip.replaceChildren(); tip.hidden=false;
      add(tip,'b','',title); lines.forEach(l=>add(tip,'div','',l));
      tip.style.left=Math.max(0,Math.min(x+14,el.clientWidth-220))+'px';
      tip.style.top=(y-tip.offsetHeight-14<0?y+18:y-tip.offsetHeight-14)+'px';
    },
    hide(){tip.hidden=true;},
  };
}
function chart(el,height,label){
  return d3.select(el).append('svg').attr('viewBox',`0 0 ${el.clientWidth} ${height}`).attr('role','img').attr('aria-label',label);
}
page.draw('ranges',el=>{
  const data=begin(el,'types'); if(!data||!el.clientWidth) return;
  const rows=data.slice().sort((a,b)=>b.rating_gap-a.rating_gap), W=el.clientWidth, m={l:182,r:14,t:6,b:50}, H=m.t+m.b+rows.length*30;
  const x=d3.scaleLinear([d3.min(rows,r=>+r.likely_low),d3.max(rows,r=>+r.likely_high)],[m.l,W-m.r]).nice(), y=(r,i)=>m.t+30*(i+.5);
  const svg=chart(el,H,'Rating gap between pricey and budget products for each product type, with likely ranges');
  x.ticks(W<560?3:7).forEach(v=>{
    svg.append('line').attr('x1',x(v)).attr('x2',x(v)).attr('y1',m.t).attr('y2',H-m.b).attr('stroke',v?'#ebe6e9':'#141114');
    svg.append('text').attr('x',x(v)).attr('y',H-m.b+20).attr('text-anchor','middle').text(v?signed(v):'0');
  });
  svg.append('text').attr('x',W-m.r).attr('y',H-6).attr('text-anchor','end').text('Pricey rates higher →');
  const g=svg.selectAll('g').data(rows).join('g');
  g.append('text').attr('class','k').attr('x',m.l-14).attr('y',y).attr('dy','.35em').attr('text-anchor','end').text(r=>r.product_type);
  g.append('line').attr('x1',r=>x(+r.likely_low)).attr('x2',r=>x(+r.likely_high)).attr('y1',y).attr('y2',y).attr('stroke','#141114').attr('stroke-width',2);
  g.append('circle').attr('cx',r=>x(+r.rating_gap)).attr('cy',y).attr('r',8).attr('fill',r=>shadeOf(r.product_type)).attr('stroke','#141114').attr('stroke-width',2);
  const tip=tipFor(el);
  g.append('rect').attr('width',W).attr('height',30).attr('y',(r,i)=>m.t+30*i).attr('fill','transparent')
    .on('pointerenter pointerdown',(e,r)=>tip.show(x(0),y(r,rows.indexOf(r)),r.product_type,[`Gap ${signed(r.rating_gap)} stars`,`Likely between ${signed(r.likely_low)} and ${signed(r.likely_high)}`,`${r.products} products`]))
    .on('pointerleave',tip.hide);
});
document.querySelectorAll('#palette details').forEach(d=>d.addEventListener('toggle',()=>page.draw('ranges')));

// Price bars with the rating on top
[['climbS','Skincare'],['climbM','Makeup']].forEach(([name,category])=>page.draw(name,el=>{
  const all=begin(el,'tiers'); if(!all) return;
  const most=d3.max(all,r=>+r.average_price);
  ['Budget','Mid','Pricey'].forEach(tier=>{
    const r=all.find(d=>d.category===category&&d.price_tier===tier); if(!r) return;
    const c=add(el,'div','ss-col');
    add(c,'span','ss-num',stars(r.average_rating));
    add(c,'i','',money(r.average_price)).style.height=260*r.average_price/most+'px';
    add(c,'span','',tier);
  });
}));

// The guessing game. Pairs are picked at random from the product list.
const play={pair:null,choice:null,right:0,rounds:0};
function deal(rows){
  const pool=rows.filter(r=>+r.reviews>=100), types=[...new Set(pool.map(r=>r.product_type))], any=a=>a[Math.floor(Math.random()*a.length)];
  for(let i=0;i<200;i++){
    const type=any(types), of=tier=>pool.filter(r=>r.product_type===type&&r.price_tier===tier), pricey=of('Pricey'), budget=of('Budget');
    if(!pricey.length||!budget.length) continue;
    const p=any(pricey), b=any(budget);
    if(+p.price_usd>+b.price_usd&&Math.abs(p.rating-b.rating)>=.1) return Math.random()<.5?[p,b]:[b,p];
  }
  return null;
}
page.draw('game',el=>{
  const rows=begin(el,'products'); if(!rows) return;
  play.pair??=deal(rows); if(!play.pair) return;
  const [a,b]=play.pair, best=+a.rating>+b.rating?a:b, done=play.choice!==null;
  add(el,'h3','',a.product_type);
  const cards=add(el,'div','ss-cards');
  play.pair.forEach((r,i)=>{
    const c=add(cards,'button','ss-card'+(done&&r!==best?' lost':'')); c.type='button'; c.disabled=done;
    c.style.setProperty('--shade',shadeOf(r.product_type));
    addDrawing(c,r.product_type);
    add(c,'span','',r.brand_name);
    add(c,'b','',r.product_name);
    add(c,'span','ss-num',money(r.price_usd));
    if(done) add(c,'b','',`${stars(r.rating)} stars`);
    c.onclick=()=>{ play.choice=i; play.rounds++; if(r===best) play.right++; page.draw('game'); el.querySelector('.ss-after button')?.focus({preventScroll:true}); };
  });
  const after=add(el,'div','ss-after'); after.setAttribute('role','status');
  if(!done) return;
  add(after,'span','',`${play.pair[play.choice]===best?'You got it!':'Not this time.'} The ${best.price_tier==='Pricey'?'pricey':'budget'} one wins. Your score: ${play.right} of ${play.rounds}`);
  const next=add(after,'button','','Next pair'); next.type='button';
  next.onclick=()=>{ play.pair=play.choice=null; page.draw('game'); el.querySelector('.ss-card')?.focus({preventScroll:true}); };
});

// Best budget buys, and every product on a chart
page.draw('buysTitle',el=>{el.textContent=chosen;});
page.draw('buys',el=>{
  const rows=begin(el,'products'); if(!rows) return;
  budgetBuys(rows,chosen).slice(0,5).forEach((r,i)=>{
    const li=add(el,'li'); add(li,'i','',i+1);
    const what=add(li,'div'); add(what,'b','',r.product_name); add(what,'small','',`${r.brand_name}. Rated ${stars(r.rating)} by ${d3.format(',')(+r.reviews)} people`);
    add(li,'span','ss-num',money(r.price_usd));
  });
});
page.draw('scatter',el=>{
  const all=begin(el,'products'); if(!all||!el.clientWidth) return;
  const rows=all.filter(r=>r.product_type===chosen), top=budgetBuys(all,chosen).slice(0,5), W=el.clientWidth, H=430, m={l:36,r:14,t:34,b:52};
  const x=d3.scaleLog(d3.extent(rows,r=>+r.price_usd),[m.l+16,W-m.r-12]), y=d3.scaleLinear([d3.min(rows,r=>+r.rating),5],[H-m.b,m.t]).nice();
  const svg=chart(el,H,`${chosen}: price against rating for ${rows.length} products`), px=r=>x(+r.price_usd), py=r=>y(+r.rating);
  y.ticks(5).forEach(v=>{
    svg.append('line').attr('x1',m.l).attr('x2',W-m.r).attr('y1',y(v)).attr('y2',y(v)).attr('stroke','#ebe6e9');
    svg.append('text').attr('x',m.l-8).attr('y',y(v)).attr('dy','.35em').attr('text-anchor','end').text(v.toFixed(1));
  });
  const [lo,hi]=x.domain(); let last=-99;
  [5,10,15,20,30,50,75,100,150,200,300,500,1000].filter(v=>v>=lo&&v<=hi).forEach(v=>{ if(x(v)-last<46) return; last=x(v); svg.append('text').attr('x',last).attr('y',H-m.b+22).attr('text-anchor','middle').text('$'+v); });
  svg.append('text').attr('x',W-m.r).attr('y',H-6).attr('text-anchor','end').text('Price →');
  svg.append('text').attr('x',0).attr('y',14).text('↑ Rating');
  svg.selectAll('circle').data(rows).join('circle').attr('cx',px).attr('cy',py).attr('r',6).attr('fill',shadeOf(chosen)).attr('stroke','#141114').attr('stroke-width',1.3);
  const g=svg.selectAll('g').data(top.slice().reverse()).join('g').attr('transform',r=>`translate(${px(r)},${py(r)})`);
  g.append('circle').attr('r',13).attr('fill','#141114').attr('stroke','#fff').attr('stroke-width',2);
  g.append('text').attr('text-anchor','middle').attr('dy','.35em').style('fill','#fff').style('font-weight',700).text(r=>top.indexOf(r)+1);
  const near=d3.Delaunay.from(rows,px,py), ring=svg.append('circle').attr('r',11).attr('fill','none').attr('stroke','#141114').attr('stroke-width',3).attr('display','none'), tip=tipFor(el);
  const hide=()=>{tip.hide();ring.attr('display','none');};
  svg.on('pointermove pointerdown',e=>{
    const at=d3.pointer(e), r=rows[near.find(...at)];
    if(Math.hypot(at[0]-px(r),at[1]-py(r))>40) return hide();
    ring.attr('display',null).attr('cx',px(r)).attr('cy',py(r));
    tip.show(px(r),py(r),r.product_name,[r.brand_name,`${money(r.price_usd)}, rated ${stars(r.rating)}`,`${d3.format(',')(+r.reviews)} reviews`]);
  }).on('pointerleave',hide);
});

// Lookalikes
page.draw('twins',el=>{
  const rows=begin(el,'dupes'); if(!rows) return;
  rows.slice().sort((a,b)=>b.match_score-a.match_score).slice(0,6).forEach(r=>{
    const card=add(el,'div','ss-twin'), pair=add(card,'div');
    [['pricey','ss-old'],['cheap','']].forEach(([k,cls])=>{
      const c=add(pair,'div',cls);
      add(c,'span','ss-num',money(r[k+'_price']));
      add(c,'span','',r[k+'_brand']); add(c,'b','',r[k+'_product']);
      add(c,'span','',`Rated ${stars(r[k+'_rating'])}`);
    });
    const match=add(card,'div','ss-match'); add(match,'i').style.setProperty('--w',r.match_score+'%');
    add(match,'span','',`${Math.round(+r.match_score)} match${r.size_checked==='Yes'?'':', size not listed'}`);
  });
});
page.draw('table',el=>{
  const rows=begin(el,'dupes'); if(!rows) return;
  rows.forEach(r=>{
    const tr=add(el,'tr');
    [`${r.pricey_brand} ${r.pricey_product}`,money(r.pricey_price),stars(r.pricey_rating),`${r.cheap_brand} ${r.cheap_product}${r.size_checked==='Yes'?'':' (size not listed)'}`,money(r.cheap_price),stars(r.cheap_rating),Math.round(+r.match_score)].forEach(v=>add(tr,'td','',v));
  });
});
paint();
// shared code ends

// Load the data files, then draw. Redraw if the window changes width.
Promise.all(Object.entries(FILES).map(async([id,file])=>{loaded[id]=await d3.csv(`data/${file}.csv?v=3`);}))
  .then(()=>{status='ok';},()=>{status='error';})
  .then(drawAll);
let width=window.innerWidth, timer;
window.addEventListener('resize',()=>{
  if(window.innerWidth===width) return;
  width=window.innerWidth; clearTimeout(timer); timer=setTimeout(drawAll,150);
});
