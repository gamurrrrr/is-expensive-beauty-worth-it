// The product drawings. Each one is an SVG, which means it is made of shapes
// described in code, so it stays sharp at any size.
// "var(--c)" is the colour of the product type.

const DEEP='color-mix(in srgb,var(--c) 62%,#141114)', PALE='color-mix(in srgb,var(--c) 30%,#fff)';
const across=(id,stops)=>`<linearGradient id="${id}">${stops.map(([at,c])=>`<stop offset="${at}" style="stop-color:${c}"/>`).join('')}</linearGradient>`;
const paints=k=>`<defs>
${across('p-black'+k,[[0,'#3a343a'],[.18,'#5c545b'],[.32,'#1d191d'],[1,'#0c0a0c']])}
${across('p-gold'+k,[[0,'#c98f35'],[.22,'#ffe9b0'],[.45,'#e6b153'],[1,'#8f5f1c']])}
${across('p-white'+k,[[0,'#ece7ea'],[.2,'#ffffff'],[.6,'#f7f3f5'],[1,'#c9c1c7']])}
${across('p-shade'+k,[[0,DEEP],[.25,PALE],[.45,'var(--c)'],[1,DEEP]])}
</defs>`;
const floor=(x,w)=>`<ellipse cx="${x}" cy="412" rx="${w}" ry="13" fill="#141114" opacity=".22"/>`;
const pans=(list,cx,cy,r)=>list.map((c,i)=>`<circle cx="${cx+(i%4)*78}" cy="${cy+Math.floor(i/4)*84}" r="${r}" style="fill:${c}"/><path d="M${cx-r+(i%4)*78} ${cy+Math.floor(i/4)*84}a${r} ${r} 0 0 1 ${2*r} 0a${r} ${r-7} 0 0 0 ${-2*r} 0z" fill="#141114" opacity=".25"/>`).join('');

const DRAW={
  lipstick:k=>`${floor(205,165)}
    <rect x="78" y="258" width="118" height="152" rx="8" fill="url(#p-black${k})"/><rect x="87" y="182" width="100" height="80" fill="url(#p-gold${k})"/><rect x="87" y="246" width="100" height="5" fill="#8f5f1c"/>
    <path d="M98 184V62c0-34 72 6 78 62v60z" fill="url(#p-shade${k})"/><path d="M98 62c0-34 72 6 78 62-34-4-68-24-78-62z" style="fill:${PALE}"/>
    <rect x="234" y="196" width="118" height="214" rx="10" fill="url(#p-black${k})"/><rect x="234" y="376" width="118" height="16" fill="url(#p-gold${k})"/>`,
  bottle:k=>`${floor(200,120)}
    <rect x="105" y="168" width="190" height="242" rx="30" fill="url(#p-white${k})"/><rect x="118" y="196" width="164" height="202" rx="20" fill="url(#p-shade${k})"/>
    <rect x="140" y="262" width="120" height="66" fill="#fff"/><path d="M156 284h88M156 304h56" stroke="#141114" stroke-width="7" stroke-linecap="round"/>
    <rect x="152" y="118" width="96" height="54" rx="6" fill="url(#p-black${k})"/><rect x="186" y="84" width="28" height="36" fill="url(#p-gold${k})"/>
    <path d="M108 44h142a18 18 0 0 1 18 18v26H132v10h-24z" fill="url(#p-black${k})"/>`,
  compact:k=>`<ellipse cx="206" cy="238" rx="184" ry="184" fill="#141114" opacity=".18"/>
    <circle cx="200" cy="222" r="184" fill="url(#p-black${k})"/><circle cx="200" cy="222" r="164" fill="url(#p-gold${k})"/><circle cx="200" cy="222" r="154" style="fill:${DEEP}"/><circle cx="200" cy="228" r="150" style="fill:var(--c)"/>
    ${d3.range(12).map(i=>`<path d="M200 212c-30-34-34-82 0-116 34 34 30 82 0 116z" transform="rotate(${i*30} 200 228)" style="fill:${PALE};stroke:${DEEP}" stroke-width="3" opacity=".62"/>`).join('')}<circle cx="200" cy="228" r="20" style="fill:${DEEP}"/>`,
  mascara:k=>`${floor(200,140)}
    <rect x="84" y="150" width="92" height="260" rx="14" fill="url(#p-shade${k})"/><rect x="84" y="150" width="92" height="22" fill="url(#p-gold${k})"/><rect x="104" y="116" width="52" height="36" fill="url(#p-black${k})"/>
    <rect x="226" y="262" width="92" height="148" rx="14" fill="url(#p-shade${k})"/><rect x="226" y="262" width="92" height="22" fill="url(#p-gold${k})"/><rect x="266" y="160" width="12" height="104" fill="#141114"/>
    ${d3.range(17).map(i=>{const w=20+16*Math.sin((i+1)/18*Math.PI);return `<path d="M${272-w} ${28+i*8}L${272+w} ${34+i*8}" stroke="#141114" stroke-width="5" stroke-linecap="round"/>`;}).join('')}`,
  pen:k=>`<path d="M34 366c70 34 150 26 226-44 26-24 58-44 104-54-32 26-54 52-78 82-74 66-184 72-252 16z" fill="#141114"/>
    <g transform="rotate(38 200 200)"><rect x="160" y="-14" width="66" height="150" rx="14" fill="url(#p-black${k})"/><rect x="160" y="124" width="66" height="16" fill="url(#p-gold${k})"/><rect x="164" y="140" width="58" height="140" fill="url(#p-shade${k})"/><path d="M164 280h58l-18 50h-22z" fill="url(#p-gold${k})"/><path d="M182 330h22l-11 46z" fill="#141114"/></g>`,
  palette:k=>`<rect x="24" y="106" width="364" height="272" rx="26" fill="#141114" opacity=".2"/><rect x="16" y="90" width="364" height="272" rx="26" fill="url(#p-black${k})"/><rect x="28" y="102" width="340" height="190" rx="18" fill="#2a252a"/>
    ${pans(['var(--c)',PALE,DEEP,'#e6b153','#f6d9c5','#8d5a4a','#fff','#c9778a'],81,156,33)}
    <rect x="44" y="312" width="308" height="28" rx="14" fill="#2a252a"/><rect x="58" y="319" width="196" height="14" rx="7" fill="url(#p-gold${k})"/><rect x="250" y="316" width="82" height="20" rx="10" style="fill:${PALE}"/>`,
  dropper:k=>`${floor(200,118)}
    <rect x="108" y="196" width="184" height="214" rx="30" fill="url(#p-shade${k})"/><rect x="108" y="256" width="184" height="100" fill="#fff"/><path d="M134 284h132M134 306h132M134 328h72" stroke="#141114" stroke-width="7" stroke-linecap="round"/>
    <rect x="152" y="138" width="96" height="60" rx="5" fill="url(#p-gold${k})"/><path d="M166 140V62a34 34 0 0 1 68 0v78z" fill="url(#p-black${k})"/>
    <path d="M330 176c26 38 38 56 38 76a38 38 0 0 1-76 0c0-20 12-38 38-76z" style="fill:${PALE}"/><path d="M346 262a20 20 0 0 1-18 14" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round"/>`,
  jar:k=>`${floor(200,172)}
    <path d="M70 214c-12-58 34-72 66-72 8-46 70-76 104-92-8 26 2 42 28 56 36 20 74 58 64 108z" style="fill:${PALE}"/><path d="M96 200c44-52 136-22 180-60M160 150c26 12 66 2 84-24" fill="none" style="stroke:${DEEP}" stroke-width="8" stroke-linecap="round" opacity=".55"/>
    <path d="M40 232h320v112a66 66 0 0 1-66 66H106a66 66 0 0 1-66-66z" fill="url(#p-white${k})"/><rect x="50" y="200" width="300" height="38" rx="8" fill="url(#p-gold${k})"/><rect x="40" y="272" width="320" height="76" fill="url(#p-shade${k})"/><path d="M146 310h108" stroke="#141114" stroke-width="10" stroke-linecap="round"/>`,
  tube:k=>`${floor(200,104)}
    <path d="M92 30h216l-22 304H114z" fill="url(#p-white${k})"/><path d="M98 116h204l-9 124H107z" fill="url(#p-shade${k})"/><rect x="84" y="20" width="232" height="26" rx="5" fill="url(#p-gold${k})"/><path d="M142 158h116M142 184h72" stroke="#141114" stroke-width="10" stroke-linecap="round"/><rect x="122" y="332" width="156" height="78" rx="12" fill="url(#p-black${k})"/>`,
  spray:k=>`${floor(190,104)}
    <rect x="100" y="178" width="180" height="232" rx="26" fill="url(#p-shade${k})"/><rect x="100" y="246" width="180" height="92" fill="#fff"/><path d="M128 276h124M128 302h74" stroke="#141114" stroke-width="8" stroke-linecap="round"/><rect x="142" y="126" width="96" height="54" fill="url(#p-gold${k})"/><rect x="156" y="66" width="68" height="62" rx="8" fill="url(#p-black${k})"/>
    ${[[262,84,9],[292,64,7],[294,98,10],[328,48,9],[330,84,7],[332,122,9],[364,66,8],[368,106,10]].map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/>`).join('')}`,
  gloss:k=>`${floor(200,140)}
    <rect x="86" y="196" width="96" height="214" rx="16" fill="url(#p-white${k})"/><rect x="97" y="208" width="74" height="190" rx="10" fill="url(#p-shade${k})"/><rect x="104" y="166" width="60" height="32" fill="url(#p-gold${k})"/>
    <rect x="222" y="232" width="96" height="178" rx="16" fill="url(#p-black${k})"/><rect x="262" y="118" width="16" height="116" fill="#3a343a"/><path d="M250 124V52c0-28 40-28 40 0v72c0 16-40 16-40 0z" fill="url(#p-shade${k})"/>`,
  lash:k=>`<path d="M40 150q160 160 320 0" fill="none" stroke="#141114" stroke-width="22" stroke-linecap="round"/>${d3.range(11).map(i=>{const t=(i+.5)/11,x=40+320*t,y=150+320*t*(1-t),a=(t-.5)*1.7,l=112;return `<path d="M${x} ${y}q${Math.sin(a)*l*.3} ${l*.75} ${Math.sin(a)*l} ${Math.cos(a)*l}" fill="none" stroke="#141114" stroke-width="12" stroke-linecap="round"/>`;}).join('')}`,
};

// Every product type gets a drawing and a shade.
const LOOK={
  'Foundation':['bottle','#eeb083'],'Blush':['compact','#ff8d80'],'Eyebrow':['pen','#d3a17c'],'Lipstick':['lipstick','#ff4f5e'],'Eyeshadow':['palette','#d59bf0'],'Eye Palettes':['palette','#ff93cf'],
  'Face Serums':['dropper','#74d3f2'],'Face Wash & Cleansers':['tube','#7de3bd'],'Mascara':['mascara','#a99bff'],'Exfoliators':['tube','#ffa46b'],'Bronzer':['compact','#e09a55'],'Lip Balm & Treatment':['gloss','#ff9ab0'],
  'Highlighter':['compact','#ffd98a'],'Concealer':['gloss','#f3c39c'],'Mists & Essences':['spray','#9fe0ee'],'Moisturizers':['jar','#c4b5ff'],'Face Primer':['tube','#ffb8d2'],'Eye Creams & Treatments':['jar','#8fc7ff'],
  'Facial Peels':['dropper','#ff9f8a'],'Lip Gloss':['gloss','#ff7ab8'],'False Eyelashes':['lash','#f5a3e0'],'Toners':['bottle','#a4e8c9'],'Face Oils':['dropper','#f6c445'],'Face Masks':['jar','#9ad97b'],
  'Setting Spray & Powder':['compact','#f1cdb6'],'Face Sunscreen':['tube','#ffd21f'],'Lip Balms & Treatments':['lipstick','#ffa09c'],'Eyeliner':['pen','#7fa8ff'],'Lip Liner':['pen','#ff7467'],
};
const shadeOf=type=>(LOOK[type]||['tube','#ffb8d2'])[1];
let count=0;                                // gives each drawing its own paint names
const drawing=type=>{
  const k='-'+(++count);
  return `<svg viewBox="0 0 400 430" aria-hidden="true" style="--c:${shadeOf(type)}">${paints(k)}${DRAW[(LOOK[type]||['tube'])[0]](k)}</svg>`;
};
