// This file draws everything on the page that comes from the data.
// Each spot in index.html marked data-draw="name" is filled by the
// page.draw('name', ...) function below with the same name.

const FILES={summary:'summary',tiers:'tiers',gaps:'gap_check',dupes:'dupes',products:'tableau_products'};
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

const one = (name, field, fmt) => page.draw(name, el => {
  const s = page.data('summary');
  el.textContent = s.status === 'ok' && s.data.length ? fmt(+s.data[0][field]) : '—';
});
one('n','products',d3.format(','));
one('gapS','skincare_gap',d3.format('.2f'));
one('gapM','makeup_gap',d3.format('.2f'));
one('blind','pricey_wins_percent',v=>Math.round(v)+'%');
one('clear','clear_types',String);
one('types','types',String);
one('matched','with_a_match',String);
one('checked','pricey_products_checked',String);

const COLOR = {'Pricey rates higher':'var(--berry)','Maybe, could be luck':'var(--gold)','No clear difference':'var(--muted-mark)'};
document.querySelectorAll('#gaps [data-key]').forEach(i=>{
  i.style.background = {yes:'var(--berry)',maybe:'var(--gold)',no:'var(--muted-mark)'}[i.dataset.key];
});

function begin(el, id){
  const s = page.data(id);
  el.replaceChildren();
  if (s.status === 'ok') return s.data;
  if (s.status === 'error') el.textContent = 'This part could not load.';
  return null;
}
function tipFor(el){
  const tip = d3.select(el).append('div').attr('class','bp-tip').style('display','none');
  return {
    show(x,y,title,lines){
      tip.style('display',null).html('');
      tip.append('b').text(title);
      lines.forEach(l=>tip.append('div').text(l));
      const h = tip.node().offsetHeight, w = 210;
      tip.style('left',Math.max(0,Math.min(x+12, el.clientWidth-w-20))+'px').style('top',(y-h-10<0?y+14:y-h-10)+'px');
    },
    hide(){tip.style('display','none');}
  };
}

function tierChart(name, category){
  page.draw(name, el=>{
    const all = begin(el,'tiers'); if(!all) return;
    const rows = ['Budget','Mid','Pricey'].map(t=>all.find(r=>r.category===category&&r.price_tier===t)).filter(Boolean);
    const W=el.clientWidth,H=190,m={l:62,r:44,t:4,b:26};
    const x=d3.scaleLinear([0,5],[m.l,W-m.r]), y=d3.scaleBand(rows.map(r=>r.price_tier),[m.t,H-m.b]).padding(.35);
    const svg=d3.select(el).append('svg').attr('viewBox',`0 0 ${W} ${H}`).attr('role','img')
      .attr('aria-label',`${category} average rating: `+rows.map(r=>`${r.price_tier} ${(+r.average_rating).toFixed(2)}`).join(', '));
    const tip=tipFor(el);
    d3.range(0,6).forEach(v=>{svg.append('line').attr('x1',x(v)).attr('x2',x(v)).attr('y1',m.t).attr('y2',H-m.b).style('stroke','var(--grid)');
      svg.append('text').attr('x',x(v)).attr('y',H-8).attr('text-anchor','middle').text(v);});
    const g=svg.selectAll('g.b').data(rows).join('g');
    // Each bar is a lipstick: its tip ends exactly at the average rating.
    const cap=x(1.3), top=r=>y(r.price_tier), h=y.bandwidth();
    g.append('path').attr('d',r=>{const t=top(r)+3,b=top(r)+h-3,e=x(+r.average_rating);return `M${cap},${t}H${e-16}Q${e-3},${t+2} ${e},${b-2}Q${e},${b} ${e-3},${b}H${cap}Z`;}).style('fill','var(--berry)');
    g.append('rect').attr('x',cap-14).attr('y',r=>top(r)+1).attr('width',18).attr('height',h-2).style('fill','var(--gold)');
    g.append('rect').attr('x',x(0)).attr('y',top).attr('width',cap-14-x(0)).attr('height',h).attr('rx',3).style('fill','var(--ink)');
    g.append('text').attr('class','bp-ink').attr('x',m.l-8).attr('y',r=>y(r.price_tier)+y.bandwidth()/2).attr('dy','.35em').attr('text-anchor','end').text(r=>r.price_tier);
    g.append('text').attr('class','bp-ink').attr('x',r=>x(+r.average_rating)+6).attr('y',r=>y(r.price_tier)+y.bandwidth()/2).attr('dy','.35em').text(r=>(+r.average_rating).toFixed(2));
    g.append('rect').attr('x',0).attr('width',W).attr('y',r=>y(r.price_tier)-6).attr('height',y.bandwidth()+12).attr('fill','transparent')
      .on('pointerenter pointerdown',(e,r)=>tip.show(x(2),y(r.price_tier),`${r.price_tier} ${category.toLowerCase()}`,[`Average rating ${(+r.average_rating).toFixed(2)}`,`Average price $${(+r.average_price).toFixed(0)}`,`${r.products} products`]))
      .on('pointerleave',tip.hide);
  });
}
tierChart('tierS','Skincare'); tierChart('tierM','Makeup');

page.draw('gaps', el=>{
  const data=begin(el,'gaps'); if(!data) return;
  const rows=data.slice().sort((a,b)=>b.rating_gap-a.rating_gap);
  const W=el.clientWidth,row=25,m={l:158,r:16,t:8,b:44},H=m.t+m.b+rows.length*row;
  const x=d3.scaleLinear([d3.min(rows,r=>+r.likely_low),d3.max(rows,r=>+r.likely_high)],[m.l,W-m.r]).nice();
  const y=i=>m.t+row*(i+.5);
  const svg=d3.select(el).append('svg').attr('viewBox',`0 0 ${W} ${H}`).attr('role','img')
    .attr('aria-label','Rating gap between pricey and budget products for each product type, with likely ranges');
  const tip=tipFor(el);
  x.ticks(W<520?4:7).forEach(v=>{
    svg.append('line').attr('x1',x(v)).attr('x2',x(v)).attr('y1',m.t).attr('y2',H-m.b).style('stroke',v===0?'var(--reference)':'var(--grid)');
    svg.append('text').attr('x',x(v)).attr('y',H-m.b+16).attr('text-anchor','middle').text(v===0?'0':d3.format('+.1f')(v));});
  svg.append('text').attr('x',W-m.r).attr('y',H-8).attr('text-anchor','end').text('Pricey rates higher →');
  if(W>=520) svg.append('text').attr('x',m.l).attr('y',H-8).text('← Budget rates higher');
  const g=svg.selectAll('g.r').data(rows).join('g');
  g.append('text').attr('class','bp-ink').attr('x',m.l-10).attr('y',(r,i)=>y(i)).attr('dy','.35em').attr('text-anchor','end').text(r=>r.product_type);
  g.append('line').attr('x1',r=>x(+r.likely_low)).attr('x2',r=>x(+r.likely_high)).attr('y1',(r,i)=>y(i)).attr('y2',(r,i)=>y(i)).style('stroke',r=>COLOR[r.verdict]).style('stroke-width',2);
  g.append('circle').attr('cx',r=>x(+r.rating_gap)).attr('cy',(r,i)=>y(i)).attr('r',5).style('fill',r=>COLOR[r.verdict]).style('stroke','var(--card)').style('stroke-width',2);
  g.append('rect').attr('x',0).attr('width',W).attr('y',(r,i)=>y(i)-row/2).attr('height',row).attr('fill','transparent')
    .on('pointerenter pointerdown',(e,r)=>tip.show(x(0),y(rows.indexOf(r)),r.product_type,[r.verdict,`Gap ${d3.format('+.2f')(r.rating_gap)} stars`,`Likely between ${d3.format('+.2f')(r.likely_low)} and ${d3.format('+.2f')(r.likely_high)}`,`${r.products} products (${r.category})`]))
    .on('pointerleave',tip.hide);
});

let chosen='Foundation';
page.draw('pick', sel=>{
  const s=page.data('products');
  const types=s.status==='ok'?d3.groups(s.data,r=>r.category,r=>r.product_type):[];
  sel.replaceChildren(...types.map(([cat,list])=>{
    const g=document.createElement('optgroup'); g.label=cat;
    list.map(d=>d[0]).sort().forEach(t=>g.append(new Option(t,t))); return g;}));
  sel.value=chosen;
  sel.onchange=()=>{chosen=sel.value; page.draw('scatter'); page.draw('gems');};
});

page.draw('scatter', el=>{
  const data=begin(el,'products'); if(!data) return;
  const rows=data.filter(r=>r.product_type===chosen);
  const W=el.clientWidth,H=360,m={l:40,r:16,t:12,b:42};
  const x=d3.scaleLog(d3.extent(rows,r=>+r.price_usd),[m.l+10,W-m.r-10]);
  const y=d3.scaleLinear([d3.min(rows,r=>+r.rating),5],[H-m.b,m.t]).nice();
  const svg=d3.select(el).append('svg').attr('viewBox',`0 0 ${W} ${H}`).attr('role','img').attr('aria-label',`Price against rating for ${rows.length} products: ${chosen}`);
  const tip=tipFor(el);
  y.ticks(5).forEach(v=>{svg.append('line').attr('x1',m.l).attr('x2',W-m.r).attr('y1',y(v)).attr('y2',y(v)).style('stroke','var(--grid)');
    svg.append('text').attr('x',m.l-8).attr('y',y(v)).attr('dy','.35em').attr('text-anchor','end').text(d3.format('.1f')(v));});
  const [lo,hi]=x.domain(); let last=-99;
  [5,10,15,20,30,50,75,100,150,200,300,500,1000].filter(v=>v>=lo&&v<=hi).forEach(v=>{ if(x(v)-last<44) return; last=x(v);
    svg.append('text').attr('x',x(v)).attr('y',H-m.b+18).attr('text-anchor','middle').text('$'+v);});
  svg.append('text').attr('x',W-m.r).attr('y',H-6).attr('text-anchor','end').text('Price (spread out so cheap ones are readable) →');
  svg.append('text').attr('x',m.l+4).attr('y',m.t+2).text('↑ Rating');
  svg.selectAll('circle').data(rows).join('circle').attr('cx',r=>x(+r.price_usd)).attr('cy',r=>y(+r.rating)).attr('r',5)
    .style('fill','var(--berry)').style('fill-opacity',.75).style('stroke','var(--card)').style('stroke-width',1.5);
  const near=d3.Delaunay.from(rows,r=>x(+r.price_usd),r=>y(+r.rating));
  const ring=svg.append('circle').attr('r',8).style('fill','none').style('stroke','var(--ink)').style('stroke-width',2).style('display','none').style('pointer-events','none');
  svg.on('pointermove pointerdown',e=>{
    const [px,py]=d3.pointer(e), r=rows[near.find(px,py)], cx=x(+r.price_usd), cy=y(+r.rating);
    if(Math.hypot(px-cx,py-cy)>40){tip.hide();ring.style('display','none');return;}
    ring.style('display',null).attr('cx',cx).attr('cy',cy);
    tip.show(cx,cy,r.product_name,[r.brand_name,`$${+r.price_usd}, rated ${(+r.rating).toFixed(2)}`,`${d3.format(',')(+r.reviews)} reviews`]);
  }).on('pointerleave',()=>{tip.hide();ring.style('display','none');});
});

function fill(body, rows, cells){
  d3.select(body).selectAll('tr').data(rows).join('tr').each(function(r){
    d3.select(this).selectAll('td').data(cells(r)).join('td').attr('class',c=>c[1]?'bp-num':null).text(c=>c[0]);
  });
}
const INK='#2f0c1b',PINK='#f3a9b8',RED='#e2426f',GOLD='#e9b872',CREAM='#fff3ec',DEEP='#8d2450';
const ART={
  lipstick:[['rect',{x:33,y:56,width:30,height:36,rx:4,fill:INK}],['rect',{x:36,y:40,width:24,height:18,fill:GOLD}],['path',{d:'M39 41V10q17 3 18 19v12z',fill:RED}]],
  pencil:[['path',{d:'M20 78l-6 10 11-5L80 27l-6-6z',fill:INK}],['path',{d:'M29 79L70 38l-7-7-41 41z',fill:RED}],['path',{d:'M70 38l10-10a5 5 0 0 0-7-7L63 31z',fill:GOLD}]],
  mascara:[['rect',{x:22,y:40,width:18,height:50,rx:6,fill:DEEP}],['rect',{x:56,y:52,width:18,height:38,rx:6,fill:GOLD}],['path',{d:'M65 52V34',stroke:INK,'stroke-width':4}],['path',{d:'M57 12h16M56 18h18M56 24h18M57 30h16',stroke:INK,'stroke-width':4,'stroke-linecap':'round'}]],
  palette:[['rect',{x:10,y:24,width:76,height:50,rx:8,fill:INK}],['circle',{cx:29,cy:40,r:9,fill:PINK}],['circle',{cx:48,cy:40,r:9,fill:RED}],['circle',{cx:67,cy:40,r:9,fill:GOLD}],['circle',{cx:29,cy:60,r:9,fill:CREAM}],['circle',{cx:48,cy:60,r:9,fill:DEEP}],['circle',{cx:67,cy:60,r:9,fill:'#b98a78'}]],
  compact:[['circle',{cx:48,cy:34,r:26,fill:INK}],['circle',{cx:48,cy:34,r:20,fill:'#dbeaf0'}],['rect',{x:20,y:62,width:56,height:22,rx:9,fill:DEEP}],['rect',{x:25,y:62,width:46,height:9,rx:4,fill:PINK}]],
  serum:[['rect',{x:28,y:42,width:40,height:48,rx:8,fill:PINK}],['rect',{x:28,y:58,width:40,height:18,fill:CREAM}],['rect',{x:37,y:30,width:22,height:13,rx:3,fill:GOLD}],['path',{d:'M41 30V14a7 7 0 0 1 14 0v16z',fill:DEEP}]],
  jar:[['path',{d:'M18 50h60v26a12 12 0 0 1-12 12H30a12 12 0 0 1-12-12z',fill:PINK}],['rect',{x:14,y:32,width:68,height:19,rx:5,fill:GOLD}],['path',{d:'M34 68h28',stroke:DEEP,'stroke-width':4,'stroke-linecap':'round'}]],
  tube:[['path',{d:'M28 12h40l-5 60H33z',fill:PINK}],['rect',{x:33,y:72,width:30,height:16,rx:3,fill:DEEP}],['path',{d:'M39 34h18M41 44h14',stroke:DEEP,'stroke-width':4,'stroke-linecap':'round'}]],
  spray:[['rect',{x:30,y:38,width:36,height:52,rx:7,fill:PINK}],['rect',{x:38,y:22,width:20,height:16,rx:3,fill:GOLD}],['path',{d:'M66 18l10-5M66 26h12M66 34l10 5',stroke:RED,'stroke-width':4,'stroke-linecap':'round'}]],
  lash:[['path',{d:'M12 44q36 34 72 0',stroke:INK,'stroke-width':6,fill:'none','stroke-linecap':'round'}],['path',{d:'M18 52l-7 13M30 59l-5 16M43 62l-2 17M55 62l3 17M67 58l6 15M78 51l8 13',stroke:DEEP,'stroke-width':4,'stroke-linecap':'round'}]],
};
const ART_FOR={'Lipstick':'lipstick','Lip Gloss':'mascara','Lip Liner':'pencil','Eyeliner':'pencil','Eyebrow':'pencil','Mascara':'mascara','Eye Palettes':'palette','Eyeshadow':'palette','Blush':'compact','Bronzer':'compact','Highlighter':'compact','Setting Spray & Powder':'compact','Face Serums':'serum','Face Oils':'serum','Foundation':'serum','Concealer':'mascara','Moisturizers':'jar','Eye Creams & Treatments':'jar','Face Masks':'jar','Facial Peels':'jar','Exfoliators':'tube','Mists & Essences':'spray','Toners':'spray','False Eyelashes':'lash'};
function art(parent,type){
  const svg=parent.append('svg').attr('class','bp-ic').attr('viewBox','0 0 96 96').attr('aria-hidden','true');
  svg.append('circle').attr('cx',48).attr('cy',50).attr('r',46).attr('fill','#f7dfe1');
  ART[ART_FOR[type]||'tube'].forEach(([tag,at])=>{const n=svg.append(tag);Object.entries(at).forEach(([k,v])=>n.attr(k,v));});
}
const money=v=>'$'+(+v), stars=v=>(+v).toFixed(2);
function fact(parent,cls,text){ return parent.append('span').attr('class',cls).text(text); }

// The guessing game. Pairs are drawn at random from the product list.
const play={pair:null,choice:null,right:0,rounds:0};
function deal(rows){
  const pool=rows.filter(r=>+r.reviews>=100), types=[...new Set(pool.map(r=>r.product_type))], any=a=>a[Math.floor(Math.random()*a.length)];
  for(let i=0;i<200;i++){
    const t=any(types), of=k=>pool.filter(r=>r.product_type===t&&r.price_tier===k), P=of('Pricey'), B=of('Budget');
    if(!P.length||!B.length) continue;
    const p=any(P), b=any(B);
    if(Math.abs(p.rating-b.rating)>=.1) return Math.random()<.5?[p,b]:[b,p];
  }
  return null;
}
page.draw('game',el=>{
  const rows=begin(el,'products'); if(!rows) return;
  if(!play.pair) play.pair=deal(rows);
  if(!play.pair) return;
  const [a,b]=play.pair, best=+a.rating>+b.rating?a:b, done=play.choice!==null, box=d3.select(el);
  box.append('h3').text(a.product_type);
  const wrap=box.append('div').attr('class','bp-pair');
  play.pair.forEach((r,i)=>{
    const btn=wrap.append('button').attr('type','button').attr('class','bp-pickme'+(done&&r===best?' bp-won':'')).property('disabled',done)
      .on('click',()=>{play.choice=i;play.rounds++;if(r===best)play.right++;page.draw('game');el.querySelector('.bp-btn')?.focus({preventScroll:true});});
    art(btn,r.product_type);
    fact(btn,'bp-brand',r.brand_name);
    fact(btn,'',r.product_name);
    fact(btn,'bp-price',money(r.price_usd));
    if(done){const l=btn.append('b');l.append('span').text('Rated ');fact(l,'',stars(r.rating));}
  });
  const say=box.append('p').attr('class','bp-say').attr('role','status');
  if(done){
    const ok=play.pair[play.choice]===best;
    say.append('b').text(ok?'You got it! ':'Not this time. ');
    say.append('span').text(best.price_tier==='Pricey'?'The pricey one is rated higher here.':'The budget one is rated higher here.');
    const row=box.append('div').attr('class','bp-row');
    row.append('span').text(`Your score: ${play.right} of ${play.rounds}`);
    row.append('button').attr('type','button').attr('class','bp-btn').text('Next pair').on('click',()=>{play.pair=null;play.choice=null;page.draw('game');el.querySelector('.bp-pickme')?.focus({preventScroll:true});});
  }
});

page.draw('gems', el=>{
  const all=begin(el,'products'); if(!all) return;
  const rows=all.filter(r=>r.product_type===chosen&&r.price_tier==='Budget'&&+r.reviews>=100).sort((a,b)=>b.rating-a.rating).slice(0,5);
  if(!rows.length) el.textContent='No budget product of this type has 100 reviews.';
  rows.forEach(r=>{
    const c=d3.select(el).append('div').attr('class','bp-gem');
    art(c,r.product_type);
    fact(c,'bp-brand',r.brand_name);
    fact(c,'',r.product_name);
    fact(c,'bp-price',money(r.price_usd));
    const l=c.append('span');l.append('span').text('Rated ');fact(l,'',stars(r.rating));
    l.append('span').text(' by ');fact(l,'',d3.format(',')(+r.reviews));l.append('span').text(' people');
  });
});

page.draw('faces', el=>{
  const rows=begin(el,'dupes'); if(!rows) return;
  rows.slice().sort((a,b)=>b.match_score-a.match_score).slice(0,6).forEach(r=>{
    const c=d3.select(el).append('div').attr('class','bp-face');
    const pair=c.append('div').attr('class','bp-pair');
    ['pricey','cheap'].forEach(k=>{
      const s=pair.append('div'); art(s,r.product_type);
      fact(s,'bp-brand',r[k+'_brand']);
      fact(s,'',r[k+'_product']);
      fact(s,'bp-price',money(r[k+'_price']));
      const l=s.append('span');l.append('span').text('Rated ');fact(l,'',stars(r[k+'_rating']));
    });
    const lab=c.append('div').attr('class','bp-meterlab');
    lab.append('span').text(r.size_checked==='Yes'?'Ingredient match':'Ingredient match (size not listed)');
    fact(lab,'',Math.round(+r.match_score)+' out of 100');
    c.append('div').attr('class','bp-meter').append('i').style('width',(+r.match_score)+'%');
  });
});
page.draw('dupes', body=>{
  const s=page.data('dupes'); body.replaceChildren(); if(s.status!=='ok') return;
  fill(body,s.data,r=>[[r.product_type],[r.pricey_brand+' '+r.pricey_product],['$'+(+r.pricey_price),1],[(+r.pricey_rating).toFixed(2),1],
    [r.cheap_brand+' '+r.cheap_product+(r.size_checked==='Yes'?'':' (size not listed)')],['$'+(+r.cheap_price),1],[(+r.cheap_rating).toFixed(2),1],[Math.round(+r.match_score),1]]);
});

// Load the data files, then draw. Redraw if the window changes width.
Promise.all(Object.entries(FILES).map(async([id,file])=>{loaded[id]=await d3.csv(`data/${file}.csv`);}))
  .then(()=>{status='ok';},()=>{status='error';})
  .then(drawAll);
let width=window.innerWidth, timer;
window.addEventListener('resize',()=>{
  if(window.innerWidth===width) return;
  width=window.innerWidth; clearTimeout(timer); timer=setTimeout(drawAll,150);
});
