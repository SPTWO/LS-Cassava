/* Financial Model tab: annual P&L, cash flow and payback projection. Scenarios are kept in settings (fm_scenarios). */
(()=>{
const APP=window.LS_APP;
if(!APP){console.warn('Financial Model: app bridge missing (reload the page)');return}

/* repayment order: the user's own order (pr) when set, else overdue interest first, then highest rate */
const ord=(a,b)=>(a.pr!=null&&b.pr!=null?a.pr-b.pr:0)||(b.first||0)-(a.first||0)||b.rate-a.rate;
let Y0=2026;const MAXY=300,SHOWY=60;/* project up to 300 years so long paybacks show their real length */let NY=6;
const YL=i=>`${Y0+i}-${String((Y0+i+1)%100).padStart(2,'0')}`;
// ----- default assumptions (LS_Projection_Model 28/08/2026) -----
const F={snk:'ຊະນະຄາມ',mn:'ເມືອງນານ'};
const DEF={
 fac:{snk:{area:41574,gArea:0,prod:520788,cap:40,gBuy:0,capT:1200,days:208,gCpx:0,gSpx:0,gDc:0,gInd:0,cpx:595.9097,ratio:3.55,spx:2755.3932,pulpPct:3.5,ppx:548,gPpx:0,tran:6.66,bio:25.35,pack:38.11,labor:11.59,elec:161.25,
          admin:1753792,benefit:33812,tax:43603,maint:[1914806,1097646],support:372927,mcap:39839,hq:454440,salL:4303427,salF:1092049},
      mn:{area:20690,gArea:0,prod:203530,cap:80.3518,gBuy:0,capT:2400,days:182,gCpx:0,gSpx:0,gDc:0,gInd:0,cpx:604.9293,ratio:3.45,spx:2728.5446,pulpPct:3.5,ppx:548,gPpx:0,tran:7.73,bio:21.14,pack:53.81,labor:13.24,elec:181.31,
          admin:1555526,benefit:69710,tax:500924,maint:[1123594,438213],support:40446,mcap:29172,hq:507777,salL:3222770,salF:1092049}},
 /* LS_Projection_Model 11/12/2026 v4: season 09-05 + actual 06-08/2026. maint 2026-27 includes one-off off-season spare-parts reserve; from 2027-28 normal level (06-08/2025 basis) */
 co:{capex:7772196,/* 2026-27: construction payables still owed (SNK 4,263,792 + MN 3,508,403) */equity:0,taxRate:0,sweep:100,cash0:3124814}, // cash0 / loans are replaced by live data when available
 loans:[{id:'LD2229000164',term:1,bal:88645351,rate:9.75},{id:'LD2229000165',term:1,bal:92535472,rate:7},{id:'LD2229400223',term:1,bal:103230900,rate:7},{id:'LD2401200321',term:4,bal:15419526,rate:9.75},{id:'LD2401200325',term:4,bal:32953000,rate:7},{id:'ດອກເບ້ຍຄ້າງ',term:1,bal:17096509,rate:0,first:1},{id:'ວົງເງິນກູ້ໃໝ່ 1',nw:1,term:5,amt:0,rate:7,y:0,bal:0}]};
// rows of the assumption table: [key, label, unit, decimals]
const G='g';
const FROWS=[['h','ປະລິມານເກັບຊື້'],['area','ເນື້ອທີ່ປູກ ໃນເຂດເກັບຊື້','ຮຕ',0],['gArea','ເນື້ອທີ່ປູກ ເພີ່ມຂຶ້ນ','ຕໍ່ປີ',1,G],['prod','ຜົນຜະລິດມັນ ສະເພາະຂົງເຂດໃກ້ໂຮງງານ','ໂຕນ/ປີ',0],
 ['cap','ສ່ວນແບ່ງທີ່ເກັບຊື້ໄດ້','ຂອງຜົນຜະລິດໃກ້ໂຮງງານ',2],['gBuy','ເກັບຊື້ ເພີ່ມຂຶ້ນ','ຕໍ່ປີ',1,G],['capT','ກຳລັງເກັບຊື້ສູງສຸດ ຂອງໂຮງງານ','ໂຕນມັນ/ມື້',0],['days','ວັນເຮັດວຽກ','ມື້/ປີ',0],
 ['=cass','ມັນທີ່ຄາດວ່າຈະເກັບຊື້ໄດ້','ໂຕນ'],['=starch','ແປ້ງທີ່ຄາດວ່າຈະຜະລິດໄດ້','ໂຕນ'],['=util','ທຽບກຳລັງການຜະລິດ ຂອງໂຮງງານ','%'],
 ['h','ລາຄາ ແລະ ອັດຕາແປງ'],['cpx','ລາຄາຊື້ມັນຕົ້ນ','ຢວນ/ໂຕນ',2],['gCpx','ລາຄາມັນ ເພີ່ມຂຶ້ນ','ຕໍ່ປີ',1,G],['ratio','ອັດຕາແປງ (ມັນ : ແປ້ງ 1)','ເທົ່າ',2],
 ['spx','ລາຄາຂາຍແປ້ງ','ຢວນ/ໂຕນ',0],['gSpx','ລາຄາແປ້ງ ເພີ່ມຂຶ້ນ','ຕໍ່ປີ',1,G],['pulpPct','ກາກມັນ ຕໍ່ ມັນຕົ້ນ','%',2],['ppx','ລາຄາຂາຍກາກມັນ','ຢວນ/ໂຕນ',0],['gPpx','ລາຄາກາກມັນ ເພີ່ມຂຶ້ນ','ຕໍ່ປີ',1,G],
 ['h','ຕົ້ນທຶນທາງກົງອື່ນ'],['tran','ຂົນສົ່ງ ແລະ ແລ່ນເອກະສານ','ຢວນ/ໂຕນແປ້ງ',2],['bio','ໄບໂອແກັດ ແລະ ຖ່ານຫີນ','ຢວນ/ໂຕນແປ້ງ',2],['pack','ອຸປະກອນແພັກກິ້ງ','ຢວນ/ໂຕນແປ້ງ',2],['labor','ແຮງງານ','ຢວນ/ໂຕນແປ້ງ',2],['elec','ໄຟຟ້າ','ຢວນ/ໂຕນແປ້ງ',2],['gDc','ຕົ້ນທຶນທາງກົງ ເພີ່ມຂຶ້ນ','ຕໍ່ປີ',1,G]];
const IROWS=[['admin','ງົບປະມານບໍລິຫານທົ່ວໄປ'],['benefit','ຜົນຕອບແທນ ອຸດໜູນພະນັກງານ'],['tax','ອາກອນປະເພດຕ່າງໆ'],['maint','ຄ່າສ້ອມແປງ ບຳລຸງຮັກສາ ຕຶກ/ໂຮງຈັກ'],['support','ຊຸກຍູ້ຕ່າງໆ'],['hq','ລາຍຈ່າຍສຳນັກງານໃຫຍ່'],['salL','ເງິນເດືອນ ລາວ'],['salF','ເງິນເດືອນ ຕ່າງປະເທດ']];
const GR={area:'gArea',prod:'gArea',cap:'gBuy',cpx:'gCpx',spx:'gSpx',ppx:'gPpx',tran:'gDc',bio:'gDc',pack:'gDc',labor:'gDc',elec:'gDc',admin:'gInd',benefit:'gInd',tax:'gInd',maint:'gInd',support:'gInd',mcap:'gInd',hq:'gInd',salL:'gInd',salF:'gInd'};
// value of an assumption for year y: own entry, else previous year × (1 + growth %)
function ser(f,k,n){const a=S.fac[f][k],g=GR[k],o=[];for(let y=0;y<n;y++){const own=y<NY&&a[y]!=null&&a[y]!=='';
 o.push(own?+a[y]:y===0?0:g?o[y-1]*(1+val(S.fac[f][g],y)/100):o[y-1])}return o}
// state: per-year overrides; index 0 always set
// live loans (debt tab) and bank cash at season start; fall back to the projection file's figures
function sysLoans(){if(!APP.LOANS.length)return DEF.loans.map(l=>({...l}));
 const cny=(v,c)=>c==='CNY'?+v||0:(+v||0)/APP.FX,out=[];let due=0;
 APP.LOANS.forEach(l=>{const mat=l.maturity?new Date(l.maturity):null;const term=mat?Math.max(1,Math.ceil((mat-APP.S0)/(365.25*864e5))):5;
  out.push({id:l.loan_no,term,bal:Math.round(cny(l.balance,l.currency)),rate:+l.rate||0});due+=cny(l.interest_due,l.currency)+cny(l.interest_due2||0,l.currency)});
 out.push({id:'ດອກເບ້ຍຄ້າງ',term:1,bal:Math.round(due),rate:0,first:1});out.push({id:'ວົງເງິນກູ້ໃໝ່ 1',nw:1,term:5,amt:0,rate:7,y:0,bal:0});return out}
function sysCash(){if(!APP.BANK.length)return DEF.co.cash0;const d0=APP.isoOf(APP.S0),U=(APP.SET.fx_other&&+APP.SET.fx_other.usd)||22000,T=(APP.SET.fx_other&&+APP.SET.fx_other.thb)||680;
 const fx=c=>c==='CNY'?1:c==='LAK'?1/APP.FX:c==='USD'?U/APP.FX:T/APP.FX;return Math.round(APP.BANK.reduce((t,r)=>t+(+r.opening||0)*fx(r.currency)+(r.date&&r.date<d0?((+r.amt_in||0)-(+r.amt_out||0))*fx(r.currency):0),0))}
let S;
function resetOps(){S.fac={};for(const f in DEF.fac){S.fac[f]={};for(const k in DEF.fac[f]){const v=DEF.fac[f][k];S.fac[f][k]=Array.isArray(v)?[...v]:[v]}}S.co={capex:[DEF.co.capex],equity:[DEF.co.equity],taxRate:[DEF.co.taxRate],sweep:[DEF.co.sweep]};S.act={}}
function reset(){S={cash0:sysCash(),loans:sysLoans(),act:{}};resetOps()}
S={cash0:0,loans:[],act:{},fac:{},co:{}};resetOps(); // live data is applied in init()
const val=(arr,y)=>{for(let i=Math.min(y,NY-1);i>=0;i--)if(arr[i]!=null&&arr[i]!=='')return +arr[i];return 0};
let SENS={spx:0,cpx:0,vol:0,ratio:0,oth:0};
// ----- engine -----
function run(sens=SENS,maxY=MAXY){
 const m=k=>1+(sens[k]||0)/100;const rows=[];const P={};for(const f in S.fac){P[f]={};for(const k in S.fac[f])P[f][k]=ser(f,k,maxY)}const loans=S.loans.map(l=>({...l,bal:l.nw?0:l.bal}));let cash=S.cash0,pay=null;
 for(let y=0;y<maxY;y++){
  const r={y,f:{}};let E=0;
  for(const f in S.fac){const A=k=>P[f][k][y];
   const avail=A('prod')*A('cap')/100*m('vol'),capMax=A('capT')*A('days'),cass=Math.min(avail,capMax),ratio=A('ratio')*m('ratio'),starch=cass/ratio;
   const rev=starch*A('spx')*m('spx'),pulp=cass*A('pulpPct')/100*A('ppx'),cassC=cass*A('cpx')*m('cpx');
   const dOth=starch*['tran','bio','pack','labor','elec'].reduce((t,k)=>t+A(k),0)*m('oth');
   const ind=IROWS.reduce((t,[k])=>t+A(k),0)*m('oth');
   const ebit=rev+pulp-cassC-dOth-ind;r.f[f]={avail,capMax,util:capMax?Math.min(100,avail/capMax*100):0,capped:avail>capMax,cass,starch,rev,pulp,cassC,dOth,ind,ebit,mcap:A('mcap')*m('oth'),a:{area:A('area'),prod:A('prod'),pulpPct:A('pulpPct'),ppx:A('ppx'),cap:A('cap'),capT:A('capT'),days:A('days'),cass,ratio,spx:A('spx')*m('spx'),cpx:A('cpx')*m('cpx'),dpt:['tran','bio','pack','labor','elec'].reduce((t,k)=>t+A(k),0)*m('oth'),ind:IROWS.map(([k,l])=>[l,A(k)*m('oth')])}};E+=ebit}
  const sum=k=>Object.values(r.f).reduce((t,x)=>t+x[k],0);['cass','starch','rev','pulp','cassC','dOth','ind','mcap'].forEach(k=>r[k]=sum(k));r.ebit=E;
  r.draw=0;loans.forEach(l=>{if(l.nw&&l.y===y&&l.amt>0){l.bal+=l.amt;r.draw+=l.amt}});
  r.debt0=loans.reduce((t,l)=>t+l.bal,0);r.int=loans.reduce((t,l)=>t+l.bal*l.rate/100,0);
  const pbt=E-r.int;r.tax=Math.max(0,pbt)*val(S.co.taxRate,y)/100;r.np=pbt-r.tax;
  r.eq=y<NY?(+S.co.equity[y]||0):0;r.capex=y<NY?(+S.co.capex[y]||0):0;/* equity and capex are one-off: not carried to later years */r.inv=r.capex+r.mcap;r.fromNp=Math.max(0,r.np-r.inv)*val(S.co.sweep,y)/100;r.repay=Math.min(r.debt0,r.fromNp+r.eq);
  r.open=loans.map(l=>l.bal);r.rates=loans.map(l=>l.rate);r.taxRate=val(S.co.taxRate,y);r.sweep=val(S.co.sweep,y);r.pay=loans.map(()=>0);let left=r.repay;[...loans].sort(ord).forEach(l=>{const q=Math.min(l.bal,left);l.bal-=q;left-=q;r.pay[loans.indexOf(l)]=q});
  r.cash0=cash;cash+=r.draw+r.eq+r.np-r.repay-r.inv;r.cash=cash;r.debt=loans.reduce((t,l)=>t+l.bal,0);r.loans=loans.map(l=>l.bal);
  r.icr=r.int?E/r.int:null;
  r.req=S.loans.map((l,i)=>{const b=r.open[i];if(!b)return 0;const st=l.nw?l.y:0,left=(+l.term||1)-(y-st);return left<=1?b:b/left});r.reqT=r.req.reduce((t,v)=>t+v,0);
  r.dscr=(r.int+r.reqT)>0?(E-r.tax)/(r.int+r.reqT):null;rows.push(r);
  if(pay==null&&r.debt<=0.5&&!loans.some(l=>l.nw&&l.amt>0&&l.y>y))pay=y;
  if(pay!=null&&y>=Math.max(pay,9))break} // keep projecting at least 10 years
 return {rows,pay}}
// ----- formatting -----
const fm=(v,d=2)=>v==null||!isFinite(v)?'—':(v<0?'−':'')+Math.abs(v).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const M=v=>fm(v/1e6,2),N0=v=>fm(v,0);
const cls=v=>v<0?'neg':'';
// ----- assumption table -----
let AT='snk';const ATABS=[['snk','ໂຮງງານ ຊະນະຄາມ'],['mn','ໂຮງງານ ເມືອງນານ'],['ind','ຕົ້ນທຶນທາງອ້ອມ (ຕໍ່ປີ)'],['loan','ເງິນກູ້ ແລະ ດອກເບ້ຍຄ້າງ'],['pol','ລົງທຶນ, ອາກອນ, ຕັດໜີ້']];
const PCT=new Set(['pulpPct','gPpx','gArea','cap','gBuy','gCpx','gSpx','gDc','gInd','taxRate','sweep','rate']);const fp=v=>fm(v,2)+'%';
const fi=v=>v==null||v===''?'':(+v).toLocaleString('en-US',{maximumFractionDigits:4}); // input value with thousands separators, full precision
function cell(arr,y,d,path){const own=arr[y]!=null&&arr[y]!=='';const [pf,pk]=path.split('.');const pc=PCT.has(pk);const v=(pk==='equity'||pk==='capex')?0:S.fac[pf]&&GR[pk]?ser(pf,pk,y+1)[y]:val(arr,y);const a=S.act[path+'|'+y]?' act':'';
 return `<input class="c${own?' own':' inh'}${a}" inputmode="decimal" data-p="${path}" data-y="${y}" value="${own?(pc?fp(arr[y]):fi(arr[y])):''}" placeholder="${pc?fp(v):fm(v,d)}">`}
function drawA(){
 $('#fm-atabs').innerHTML=ATABS.map(([k,l])=>`<button aria-pressed="${k===AT}" data-t="${k}">${l}</button>`).join('');
 const Ys=[...Array(NY)].map((_,y)=>y),C=NY+2;
 const hd=`<thead><tr><th class="lab">ລາຍການ</th>${Ys.map(y=>`<th class="yr">${YL(y)}${y===NY-1&&NY>6?' <button class="yb" data-yr="-1" title="ລຶບປີນີ້">×</button>':''}</th>`).join('')}<th class="addc"><button class="yb add" data-yr="1">+ ເພີ່ມປີ</button></th></tr></thead>`;
 const sec=t=>`<tr class="sec"><td colspan="${C}">${t}</td></tr>`;
 const row=(l,u,fn,c='')=>`<tr class="${c}"><td class="lab">${l}</td>${Ys.map(y=>`<td>${fn(y)}</td>`).join('')}<td></td></tr>`;
 let b='';
 if(AT==='snk'||AT==='mn'){b=FROWS.map(([k,l,u,d,g])=>k==='h'?sec(l):k[0]==='='?row(l,u,y=>`<span data-cv="${AT}|${k.slice(1)}|${y}"></span>`,'cv'):row(l,u,y=>g&&!y?'':cell(S.fac[AT][k],y,d,AT+'.'+k),g?'gr':'')).join('')}
 else if(AT==='ind'){b=['snk','mn'].map(f=>sec(`${F[f]} <span class="u">ຍອດຕໍ່ປີ, ລວມຊ່ວງປິດລະດູ</span>`)+IROWS.map(([k,l])=>row(l,'ຢວນ/ປີ',y=>cell(S.fac[f][k],y,0,f+'.'+k))).join('')+row('ລົງທຶນປົກກະຕິ (ຊື້ຊັບສິນ) · ໃນກະແສເງິນສົດ','ຢວນ/ປີ',y=>cell(S.fac[f].mcap,y,0,f+'.mcap'))+row('ຕົ້ນທຶນທາງອ້ອມ ແລະ ລົງທຶນປົກກະຕິ ເພີ່ມຂຶ້ນ','ຕໍ່ປີ',y=>y?cell(S.fac[f].gInd,y,1,f+'.gInd'):'','gr')).join('')}
 else if(AT==='pol'){b=[['equity','ເພີ່ມທຶນ ຈາກຜູ້ຖືຫຸ້ນ (ເອົາໄປຕັດໜີ້)','ຢວນ',0],['capex','ການລົງທຶນ (Capex)','ຢວນ/ປີ',0],['taxRate','ອາກອນກຳໄລ','%',1],['sweep','ເອົາກຳໄລສຸດທິໄປຕັດໜີ້','%',0]].map(([k,l,u,d])=>row(l,u,y=>cell(S.co[k],y,d,'co.'+k))).join('')+
  `<tr><td class="lab">ເງິນສົດ ຕົ້ນປີ 2026-27</td><td><input class="c own" data-p="cash0" value="${fi(S.cash0)}"></td><td colspan="${NY}" class="sub" style="text-align:left">ກຳໄລສ່ວນທີ່ບໍ່ໄດ້ເອົາໄປຕັດໜີ້ ຈະສະສົມເປັນເງິນສົດ</td></tr>`}
 else{const ex=S.loans.map((l,i)=>[l,i]).filter(([l])=>!l.nw),nw=S.loans.map((l,i)=>[l,i]).filter(([l])=>l.nw),rk=l=>[...S.loans].sort(ord).indexOf(l)+1;
  const yo=sel=>[...Array(Math.max(NY,10))].map((_,y)=>`<option value="${y}"${y===sel?' selected':''}>${YL(y)}</option>`).join('');
  $('#fm-tA').className='at lt';$('#fm-tA').innerHTML=`<thead><tr><th>ບັນຊີ</th><th>ຍອດເຫຼືອ 2026-27 / ວົງເງິນໃໝ່ (ຢວນ)</th><th>ອັດຕາດອກເບ້ຍ / ປີ</th><th>ເບີກໃນປີ</th><th>ອາຍຸທີ່ເຫຼືອ (ປີ)</th><th>ລຳດັບຕັດໜີ້</th><th></th></tr></thead><tbody>`+
  ex.map(([l,i])=>`<tr><td>${l.id}</td><td><input class="c" style="width:140px" data-p="loan.${i}.bal" value="${fi(l.bal)}"></td><td><input class="c" data-p="loan.${i}.rate" value="${fp(l.rate)}"></td><td class="sub">ມີຢູ່ແລ້ວ</td><td><input class="c own" style="width:80px" data-p="loan.${i}.term" value="${fi(l.term)}"></td><td><input class="c own" style="width:60px;text-align:center" data-p="loan.${i}.pr" value="${rk(l)}"></td><td></td></tr>`).join('')+
  `<tr class="sec"><td colspan="7">ວົງເງິນກູ້ໃໝ່ <span class="u">ເບີກຕົ້ນປີທີ່ເລືອກ · ເງິນເຂົ້າເປັນເງິນສົດ ແລະ ເພີ່ມຍອດໜີ້</span></td></tr>`+
  nw.map(([l,i])=>`<tr><td><input class="c" style="width:190px;text-align:left" data-p="loan.${i}.id" value="${l.id}"></td><td><input class="c" style="width:140px" data-p="loan.${i}.amt" value="${fi(l.amt)}"></td><td><input class="c" data-p="loan.${i}.rate" value="${fp(l.rate)}"></td><td><select class="c" style="width:110px" data-p="loan.${i}.y">${yo(l.y)}</select></td><td><input class="c own" style="width:80px" data-p="loan.${i}.term" value="${fi(l.term)}"></td><td><input class="c own" style="width:60px;text-align:center" data-p="loan.${i}.pr" value="${rk(l)}"></td><td><button class="yb" data-dl="${i}" title="ລຶບ">×</button></td></tr>`).join('')+
  `<tr><td colspan="7"><button class="yb add" data-nl="1">+ ເພີ່ມວົງເງິນກູ້ໃໝ່</button> <button class="yb" data-rl="1">↺ ດຶງຍອດເງິນກູ້ ຈາກແຖບ ພັນທະໜີ້ສິນ</button> <span class="sub">${APP.LOANS.length} ບັນຊີ ໃນລະບົບ</span></td></tr>`+
  `<tr class="tot"><td>ລວມ ໜີ້ປັດຈຸບັນ</td><td>${N0(ex.reduce((t,[l])=>t+l.bal,0))}</td><td colspan="5"></td></tr></tbody>`;return}
 $('#fm-tA').className='at';$('#fm-tA').innerHTML=hd+'<tbody>'+b+'</tbody>';fillCV()}
const $=s=>document.querySelector(s);
$('#fm-atabs').onclick=e=>{const b=e.target.closest('[data-t]');if(b){AT=b.dataset.t;drawA()}};
// add / remove a year column of assumptions (years after the last column follow it + growth %)
$('#fm-tA').addEventListener('click',e=>{const nl=e.target.closest('[data-nl]'),dl=e.target.closest('[data-dl]');
 if(e.target.closest('[data-rl]')){S.loans=sysLoans();S.cash0=sysCash();drawA();calc();return}
 if(nl){S.loans.push({id:'ວົງເງິນກູ້ໃໝ່ '+(S.loans.filter(l=>l.nw).length+1),nw:1,term:5,amt:0,rate:7,y:0,bal:0});{const n=S.loans[S.loans.length-1];if(S.loans.some(l=>l.pr!=null))n.pr=S.loans.length}drawA();calc();return}
 if(dl){S.loans.splice(+dl.dataset.dl,1);if(S.loans.some(l=>l.pr!=null))[...S.loans].sort(ord).forEach((x,k)=>x.pr=k+1);drawA();calc();return}
 const b=e.target.closest('[data-yr]');if(!b)return;
 if(+b.dataset.yr>0)NY=Math.min(NY+1,SHOWY);else if(NY>6){NY--;const cut=a=>{if(Array.isArray(a))a.length=Math.min(a.length,NY)};for(const f in S.fac)for(const k in S.fac[f])cut(S.fac[f][k]);for(const k in S.co)cut(S.co[k])}
 drawA();calc()});
$('#fm-tA').addEventListener('input',e=>{const t=e.target;if(!t.dataset.p)return;const p=t.dataset.p.split('.'),y=+t.dataset.y,v=t.value.trim()===''?null:+t.value.replace(/[,%\s]/g,'');
 if(p[0]==='loan'&&p[2]==='pr')return;/* order is applied on change */
 if(p[0]==='cash0')S.cash0=v||0;else if(p[0]==='loan'){const L=S.loans[+p[1]];if(p[2]==='id')L.id=t.value;else if(p[2]==='y')L.y=+t.value;else L[p[2]]=v||0}else if(p[0]==='co')S.co[p[1]][y]=(v==null&&y===0)?DEF.co[p[1]]:v;else S.fac[p[0]][p[1]][y]=(v==null&&y===0)?D0(DEF.fac[p[0]][p[1]]):v;/* blank first year = back to default, not 0 */
 delete S.act[t.dataset.p+'|'+y];t.classList.toggle('inh',v==null&&y>0);t.classList.remove('act');calc()});
$('#fm-tA').addEventListener('change',e=>{const t=e.target,p=(t.dataset.p||'').split('.');
 if(p[0]==='loan'&&p[2]==='pr'){const L=S.loans[+p[1]],o=[...S.loans].sort(ord).filter(x=>x!==L),n=Math.max(1,Math.min(o.length+1,Math.round(+t.value)||1));o.splice(n-1,0,L);o.forEach((x,k)=>x.pr=k+1);calc()}
 drawA()});
// actual data (sample numbers standing in for the system's data)
$('#fm-actBtn').onclick=()=>{drawMonths();$('#fm-actBox').classList.toggle('on')};
const CODE={tran:'tran',bio:'bio',packing:'pack',labor:'labor',electric:'elec',admin:'admin',benefits:'benefit',insurance:'benefit',lease:'admin',tax:'tax',maint:'maint',/* cons = construction, project capex: not pulled into P&L */support:'support',asset:'mcap',hq:'hq',salary:'salL','salary-f':'salF'};
const mlab=i=>{const d=APP.monthDate(i);return String(d.getMonth()+1).padStart(2,'0')+'/'+d.getFullYear()};
function drawMonths(){const ms=[...new Set(['xan','nan'].flatMap(f=>(APP.CMF[f]||[])))].sort((a,b)=>a-b);
 $('#fm-months').innerHTML=ms.length?ms.map(i=>`<label class="chip"><input type="checkbox" value="${i}"${i<APP.NOWI?' checked':''}> ${mlab(i)}${i>=APP.NOWI?' (ຍັງບໍ່ຄົບເດືອນ)':''}</label>`).join(''):'<span class="sub">ຍັງບໍ່ມີຂໍ້ມູນຕົ້ນທຶນລາຍເດືອນ</span>'}
// averages of the chosen months, per factory (system code xan = SNK, nan = MN)
function actual(I){const inI=d=>d&&I.includes(APP.mi(d)),out={};
 [['snk','xan'],['mn','nan']].forEach(([f,fc])=>{const o={};
  const pr=APP.PROC.filter(r=>r.factory===fc&&inI(r.d)&&(+r.net_kg||0)>0),kg=pr.reduce((t,r)=>t+(+r.net_kg),0),kip=pr.reduce((t,r)=>t+(+r.amount||0),0);if(kg&&kip)o.cpx=kip/kg*1000/APP.FX;
  const sh=APP.SHIP.filter(r=>r.factory===fc&&inI(r.d)&&(+r.tons||0)>0),tn=sh.reduce((t,r)=>t+(+r.tons),0),am=sh.reduce((t,r)=>t+(+r.amount||0),0);if(tn&&am)o.spx=am/tn;
  const pd=APP.PROD.filter(r=>r.factory===fc&&inI(r.d)),raw=pd.reduce((t,r)=>t+(+r.raw_kg||0),0),outk=pd.reduce((t,r)=>t+(+r.output_kg||0),0);if(raw&&outk)o.ratio=raw/outk;
  const st=outk/1000,cs={};(window.LS_COSTS||[]).filter(r=>r.factory===fc&&I.includes(APP.mi(APP.toDate(r.month)))).forEach(r=>{const k=CODE[String(r.code||'').toLowerCase()];if(k)cs[k]=(cs[k]||0)+(+r.amount||0)});
  ['tran','bio','pack','labor','elec'].forEach(k=>{if(st&&cs[k]!=null)o[k]=cs[k]/st});
  [...IROWS.map(r=>r[0]),'mcap'].forEach(k=>{if(cs[k]!=null)o[k]=cs[k]/I.length*12});out[f]=o});return out}
$('#fm-actGo').onclick=()=>{const I=[...document.querySelectorAll('#fm-months input:checked')].map(x=>+x.value);if(!I.length){$('#fm-actMsg').textContent='ເລືອກຢ່າງໜ້ອຍ 1 ເດືອນ';return}
 const A=actual(I);let n=0;for(const f in A)for(const k in A[f]){S.fac[f][k][0]=Math.round(A[f][k]*100)/100;S.act[f+'.'+k+'|0']=1;n++}
 $('#fm-actMsg').textContent=n?'':'ບໍ່ພົບຂໍ້ມູນ ໃນເດືອນທີ່ເລືອກ';drawA();calc();if(n)$('#fm-actBox').classList.remove('on')};
$('#fm-resetBtn').onclick=()=>{resetOps();NY=6;drawA();calc()};
document.querySelectorAll('#v-fm .sl input').forEach(r=>r.oninput=()=>{SENS[r.dataset.k]=+r.value;r.nextElementSibling.textContent=(r.value>0?'+':'')+r.value+'%';calc()});
document.querySelectorAll('#v-fm .seg').forEach(g=>g.onclick=e=>{const b=e.target.closest('button');if(!b)return;g.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));if(g.id==='fm-fsel'){PF=b.dataset.f;calc()}
});
let PF='all';
function calc(){
 const {rows:rowsAll,pay}=run();const rows=pay==null?rowsAll.slice(0,SHOWY):rowsAll;const rk=pay==null?rows:rows.slice(0,pay+1);const r0=rows[0];const yrs=pay==null?'ຄືນບໍ່ໄດ້':pay+1;
 const totInt=rk.reduce((t,r)=>t+r.int,0),totRep=rk.reduce((t,r)=>t+r.repay,0),avgRep=totRep/rk.length,debtAll=r0.debt0+S.loans.filter(l=>l.nw&&l.y>0).reduce((t,l)=>t+(+l.amt||0),0);
 const X=v=>v==null?'—':fm(v,2)+'x';const avg=k=>{const v=rk.map(r=>r[k]).filter(x=>x!=null&&isFinite(x));return v.length?v.reduce((t,x)=>t+x,0)/v.length:null};const avD=avg('dscr'),avI=avg('icr'),per=pay==null?`(${SHOWY} ປີ)`:`(${rk.length} ປີ ຈົນຄືນທຶນ)`;const icrY=rk.find(r=>r.icr!=null&&r.icr>=1.5),dY=rk.find(r=>r.dscr!=null&&r.dscr>=1.2);
 $('#fm-kpi').innerHTML=[
  [pay==null?'bad':'ok','ໄລຍະຄືນທຶນ',pay==null?yrs:`${yrs} <small>ປີ</small>`,pay==null?'ກຳໄລບໍ່ພໍຕັດໜີ້ ໃຫ້ໝົດໄດ້':`ໜີ້ທະນາຄານ + ດອກເບ້ຍຄ້າງ ໝົດໃນປີ ${YL(pay)}`],
  ['','ດອກເບ້ຍທີ່ຈ່າຍທັງໝົດ',`${fm(totInt/1e6,0)} <small>ລ້ານຢວນ</small>`,pay==null?`ໃນ ${SHOWY} ປີທຳອິດ · ທຽບໜີ້ ${fm(debtAll/1e6,0)} ລ້ານ`:`ຈົນຄືນທຶນ · ທຽບໜີ້ ${fm(debtAll/1e6,0)} ລ້ານ`],
  [avD>=1.2?'ok':'bad',`DSCR ສະເລ່ຍ ${per}`,X(avD),`ເກນ ≥ 1.20x · ປີ 2026-27: ${X(r0.dscr)} · ${dY?'ຮອດເກນປີ '+YL(dY.y):'ບໍ່ຮອດເກນ'}`],
  [avI>=1.5?'ok':'bad',`ICR ສະເລ່ຍ ${per}`,X(avI),`ເກນ ≥ 1.50x · ປີ 2026-27: ${X(r0.icr)} · ${icrY?'ຮອດເກນປີ '+YL(icrY.y):'ບໍ່ຮອດເກນ'}`]].map(([c,l,v,d])=>`<div class="kpi ${c}"><div class="l">${l}</div><div class="v">${v}</div><div class="d">${d}</div></div>`).join('');
 // tables: show until payback (+1) or first 15 years
 const show=pay==null?rows:rows.slice(0,pay+1); // columns run to the payback year (all years when debt is never repaid)
 const g=(r,k)=>PF==='all'?r[k]:r.f[PF][k];
 const hd=`<thead><tr><th>ລາຍການ</th>${show.map(r=>`<th>${YL(r.y)}</th>`).join('')}</tr></thead>`;
 const line=(l,f,c='',k='')=>`<tr class="${c}"><td>${l}</td>${show.map(r=>{const v=f(r);return `<td class="${cls(v)} x" data-k="${k}" data-y="${r.y}">${M(v)}</td>`}).join('')}</tr>`;
 const lineT=(l,f,d=0,u='',k='')=>`<tr><td>${l}<span class="u">${u}</span></td>${show.map(r=>`<td class="x" data-k="${k}" data-y="${r.y}">${fm(f(r),d)}</td>`).join('')}</tr>`;
 let pl=hd+'<tbody>'+lineT('ເກັບຊື້ມັນຕົ້ນ',r=>g(r,'cass'),0,'ໂຕນ','cass')+lineT('ຜະລິດແປ້ງ',r=>g(r,'starch'),0,'ໂຕນ','starch')+
  line('ລາຍຮັບຂາຍແປ້ງ',r=>g(r,'rev'),'','rev')+line('ລາຍຮັບກາກມັນ',r=>g(r,'pulp'),'','pulp')+line('ລາຍຮັບລວມ',r=>g(r,'rev')+g(r,'pulp'),'tot','revT')+
  line('ຕົ້ນທຶນມັນຕົ້ນ',r=>-g(r,'cassC'),'','cassC')+line('ຕົ້ນທຶນທາງກົງອື່ນ',r=>-g(r,'dOth'),'','dOth')+line('ກຳໄລຂັ້ນຕົ້ນ',r=>g(r,'rev')+g(r,'pulp')-g(r,'cassC')-g(r,'dOth'),'tot','gross')+
  line('ຕົ້ນທຶນທາງອ້ອມ',r=>-g(r,'ind'),'','ind')+line('ກຳໄລດຳເນີນງານ (EBIT)',r=>PF==='all'?r.ebit:r.f[PF].ebit,'tot','ebit');
 if(PF==='all')pl+=line('ດອກເບ້ຍທະນາຄານ',r=>-r.int,'','int')+line('ອາກອນກຳໄລ',r=>-r.tax,'','tax')+line('ກຳໄລສຸດທິ',r=>r.np,'key','np');
 else pl+=`<tr><td colspan="${show.length+1}" class="sub">ດອກເບ້ຍ ແລະ ອາກອນ ຄິດລວມທັງບໍລິສັດ (ເບິ່ງ "ລວມ LS")</td></tr>`;
 $('#fm-tPL').innerHTML=pl+'</tbody>';
 let cf=hd+'<tbody>'+line('ເງິນສົດ ຕົ້ນປີ',r=>r.cash0,'','cash0')+line('ເບີກເງິນກູ້ໃໝ່',r=>r.draw,'','draw')+line('ເພີ່ມທຶນ',r=>r.eq,'','eq')+line('ກຳໄລສຸດທິ',r=>r.np,'','np')+line('ລົງທຶນປົກກະຕິ (ຊື້ຊັບສິນ)',r=>-r.mcap,'','mcap')+line('ລົງທຶນ (Capex)',r=>-r.capex,'','capex')+line('ຕັດໜີ້',r=>-r.repay,'','repay')+line('ເງິນສົດ ທ້າຍປີ',r=>r.cash,'tot','cash')+
  `<tr class="sec"><td colspan="${show.length+1}">ຍອດໜີ້ ທ້າຍປີ</td></tr>`+
  S.loans.map((l,i)=>line(`${l.id} <span class="u">${l.rate}%</span>`,r=>r.loans[i],'','loan'+i)).join('')+line('ລວມໜີ້ + ດອກເບ້ຍຄ້າງ',r=>r.debt,'key','debt')+
  `<tr class="sec"><td colspan="${show.length+1}">ຄວາມສາມາດຊຳລະໜີ້</td></tr>`+line('ຕົ້ນທຶນທີ່ຕ້ອງຈ່າຍ ຕາມອາຍຸເງິນກູ້',r=>r.reqT,'','req')+`<tr><td>DSCR <span class="u">ເກນ ≥ 1.20x</span></td>${show.map(r=>`<td class="x" data-k="dscr" data-y="${r.y}">${r.dscr==null?'—':`<span class="flag ${r.dscr>=1.2?'g':r.dscr>=1?'w':'r'}">${fm(r.dscr,2)}x</span>`}</td>`).join('')}</tr>`+`<tr><td>ICR <span class="u">ເກນ ≥ 1.50x</span></td>${show.map(r=>`<td class="x" data-k="icr" data-y="${r.y}">${r.icr==null?'—':`<span class="flag ${r.icr>=1.5?'g':r.icr>=1?'w':'r'}">${fm(r.icr,2)}x</span>`}</td>`).join('')}</tr></tbody>`;
 $('#fm-tCF').innerHTML=cf;LAST=rows;fillCV();
 // chart
 const all=show;const W=760,H=260,P=44,xs=(W-P-10)/all.length;
 const mx=Math.max(...all.map(r=>Math.max(r.debt0,r.cash,r.np,1))),mn=Math.min(0,...all.map(r=>Math.min(r.np,r.cash)));
 const yv=v=>10+(H-40)*(mx-v)/(mx-mn);let s=`<svg class="chart" viewBox="0 0 ${W} ${H}" width="100%">`;
 for(let i=0;i<=4;i++){const v=mn+(mx-mn)*i/4;s+=`<line x1="${P}" x2="${W-8}" y1="${yv(v)}" y2="${yv(v)}" stroke="#e6eee4"/><text x="${P-6}" y="${yv(v)+4}" text-anchor="end" font-size="10" fill="#6f877a">${fm(v/1e6,0)}</text>`}
 all.forEach((r,i)=>{const x=P+i*xs;s+=`<rect x="${x+xs*.2}" y="${Math.min(yv(r.np),yv(0))}" width="${xs*.6}" height="${Math.abs(yv(r.np)-yv(0))}" fill="${r.np<0?'#f2b8b0':'#d3ecd6'}" stroke="${r.np<0?'#c02a2a':'#1e8a45'}" stroke-width=".6"/>`;
  if(i%Math.ceil(all.length/10)===0)s+=`<text x="${x+xs/2}" y="${H-12}" text-anchor="middle" font-size="10" fill="#6f877a">${YL(r.y).slice(2)}</text>`});
 const pth=(k,c)=>`<path d="${all.map((r,i)=>`${i?'L':'M'}${P+i*xs+xs/2},${yv(r[k])}`).join('')}" fill="none" stroke="${c}" stroke-width="2.4"/>`;
 s+=pth('debt','#c02a2a')+pth('cash','#2f5fb0')+'</svg>';$('#fm-ch').innerHTML=s;
 // heat map
 const st=[-10,-5,0,5,10];let h=`<tr><td></td>${st.map(c=>`<td style="background:var(--surface-2)">${c>0?'+':''}${c}%</td>`).join('')}</tr>`;
 st.slice().reverse().forEach(sp=>{h+=`<tr><td>${sp>0?'+':''}${sp}%</td>`+st.map(cp=>{const o=run({...SENS,spx:SENS.spx+sp,cpx:SENS.cpx+cp},MAXY);const p=o.pay==null?null:o.pay+1;
  const bg=p==null?'#fbe4e2':p<=10?'#cfeed8':p<=20?'#fdf0d8':'#fde2d6';return `<td style="background:${bg}">${p==null?'ບໍ່ໄດ້':p}</td>`}).join('')+'</tr>'});
 $('#fm-heat').innerHTML=h}

let LAST=[];
function fillCV(){document.querySelectorAll('#v-fm [data-cv]').forEach(el=>{const [f,k,y]=el.dataset.cv.split('|');const r=LAST[+y];if(!r){el.textContent='—';return}const x=r.f[f];
  if(k==='util'){el.innerHTML=fm(x.util,2)+'%'+(x.capped?' <span class="flag w">ເຕັມກຳລັງ</span>':'');el.className=''}else{el.textContent=fm(x[k],0);el.className=''}})}
const t0=v=>fm(v,0),t2=v=>fm(v,2);
function explain(k,y){const r=LAST[y];if(!r)return null;const fs=PF==='all'?['snk','mn']:[PF];const Y=YL(y);
 const per=(fn)=>fs.map(f=>`<div class="ln"><b>${F[f]}</b> ${fn(r.f[f].a,r.f[f])}</div>`).join('');
 const sumL=fs.length>1?`<div class="ln sum">ລວມ 2 ໂຮງງານ: ${['cass','starch'].includes(k)?t0(r[k])+' ໂຕນ':M(r[k])+' ລ້ານ'}</div>`:'';
 const lns=l=>l.map(x=>`<div class="ln">${x}</div>`).join('');
 switch(k){
 case 'cass':return ['ເກັບຊື້ມັນຕົ້ນ','ຜົນຜະລິດມັນ ຂົງເຂດໃກ້ໂຮງງານ × % ເກັບຊື້ໄດ້, ແຕ່ບໍ່ເກີນກຳລັງໂຮງງານ (ໂຕນ/ມື້ × ວັນເຮັດວຽກ)'+(SENS.vol?` · Sensitivity ${SENS.vol}%`:''),per((a,x)=>`ຜົນຜະລິດ ${t0(a.prod)} t (ເນື້ອທີ່ ${t0(a.area)} ຮຕ) × ${t2(a.cap)}% = ${t0(x.avail)} t · ກຳລັງ ${t0(a.capT)} × ${t0(a.days)} = ${t0(x.capMax)} t → <b>${t0(x.cass)} t</b>${x.capped?' <span class="flag w">ເຕັມກຳລັງ</span>':''}`)+sumL];
 case 'starch':return ['ຜະລິດແປ້ງ','ມັນຕົ້ນ ÷ ອັດຕາແປງ (ມັນຈັກໂຕນ ໄດ້ແປ້ງ 1 ໂຕນ)',per((a,x)=>`${t0(a.cass)} ÷ ${t2(a.ratio)} = ${t0(x.starch)} ໂຕນ`)+sumL];
 case 'rev':return ['ລາຍຮັບຂາຍແປ້ງ','ແປ້ງທີ່ຜະລິດໄດ້ × ລາຄາຂາຍແປ້ງ (ສົມມຸດວ່າຂາຍໝົດໃນປີ)',per((a,x)=>`${t0(x.starch)} t × ${t0(a.spx)} = ${M(x.rev)} ລ້ານ`)+sumL];
 case 'cassC':return ['ຕົ້ນທຶນມັນຕົ້ນ','ມັນຕົ້ນທີ່ເກັບຊື້ × ລາຄາຊື້ມັນ',per((a,x)=>`${t0(a.cass)} t × ${t2(a.cpx)} = ${M(x.cassC)} ລ້ານ`)+sumL];
 case 'dOth':return ['ຕົ້ນທຶນທາງກົງອື່ນ','ແປ້ງ × (ຂົນສົ່ງ + ໄບໂອ/ຖ່ານຫີນ + ແພັກກິ້ງ + ແຮງງານ + ໄຟຟ້າ ຕໍ່ໂຕນ) ',per((a,x)=>`${t0(x.starch)} t × ${t2(a.dpt)} = ${M(x.dOth)} ລ້ານ`)+sumL];
 case 'pulp':return ['ລາຍຮັບກາກມັນ','ມັນຕົ້ນ × % ກາກມັນ × ລາຄາກາກມັນ',per((a,x)=>`${t0(a.cass)} t × ${t2(a.pulpPct)}% × ${t0(a.ppx)} = ${M(x.pulp)} ລ້ານ`)+sumL];
 case 'revT':return ['ລາຍຮັບລວມ','ລາຍຮັບຂາຍແປ້ງ + ລາຍຮັບກາກມັນ',per((a,x)=>`${M(x.rev)} + ${M(x.pulp)} = ${M(x.rev+x.pulp)} ລ້ານ`)];
 case 'gross':return ['ກຳໄລຂັ້ນຕົ້ນ','ລາຍຮັບລວມ − ຕົ້ນທຶນມັນ − ຕົ້ນທຶນທາງກົງອື່ນ',per((a,x)=>`${M(x.rev+x.pulp)} − ${M(x.cassC)} − ${M(x.dOth)} = ${M(x.rev+x.pulp-x.cassC-x.dOth)} ລ້ານ`)];
 case 'ind':return ['ຕົ້ນທຶນທາງອ້ອມ','ລວມ 10 ລາຍການ ໃນແຖບ "ຕົ້ນທຶນທາງອ້ອມ" ຂອງປີ '+Y+' (ຍອດຕໍ່ປີ, ລວມຊ່ວງປິດລະດູ)',fs.map(f=>`<div class="ln"><b>${F[f]}: ${M(r.f[f].ind)} ລ້ານ</b></div>`+r.f[f].a.ind.filter(([,v])=>v).sort((p,q)=>q[1]-p[1]).slice(0,4).map(([l,v])=>`<div class="ln mini">· ${l} ${M(v)}</div>`).join('')).join('')];
 case 'ebit':return ['ກຳໄລດຳເນີນງານ (EBIT)','ກຳໄລຂັ້ນຕົ້ນ − ຕົ້ນທຶນທາງອ້ອມ (ກ່ອນດອກເບ້ຍ ແລະ ອາກອນ)',per((a,x)=>`${M(x.rev+x.pulp-x.cassC-x.dOth)} − ${M(x.ind)} = ${M(x.ebit)} ລ້ານ`)];
 case 'int':return ['ດອກເບ້ຍທະນາຄານ','ຍອດໜີ້ຕົ້ນປີ × ອັດຕາດອກເບ້ຍ ຂອງແຕ່ລະບັນຊີ. ໜີ້ຫຼຸດ → ດອກເບ້ຍປີຕໍ່ໄປຫຼຸດ',S.loans.map((l,i)=>r.rates[i]?`<div class="ln">${l.id}: ${M(r.open[i])} × ${r.rates[i]}% = ${M(r.open[i]*r.rates[i]/100)}</div>`:'').join('')+`<div class="ln sum">ລວມ ${M(r.int)} ລ້ານ</div>`];
 case 'tax':return ['ອາກອນກຳໄລ','(EBIT − ດອກເບ້ຍ) × ອັດຕາອາກອນ. ປີທີ່ຂາດທຶນ = 0',lns([`(${M(r.ebit)} − ${M(r.int)}) × ${r.taxRate}% = ${M(r.tax)} ລ້ານ`])];
 case 'np':return ['ກຳໄລສຸດທິ','EBIT − ດອກເບ້ຍ − ອາກອນ',lns([`${M(r.ebit)} − ${M(r.int)} − ${M(r.tax)} = ${M(r.np)} ລ້ານ`])];
 case 'cash0':return ['ເງິນສົດ ຕົ້ນປີ',y?'= ເງິນສົດ ທ້າຍປີ '+YL(y-1):'ເອົາຈາກ Assumption "ເງິນສົດ ຕົ້ນປີ 2026-27"',lns([`${M(r.cash0)} ລ້ານ`])];
 case 'capex':return ['ລົງທຶນ (Capex)','ເອົາຈາກ Assumption "ການລົງທຶນ" ຂອງປີ '+Y+' (ສະເພາະປີທີ່ໃສ່). ຈ່າຍຈາກກຳໄລກ່ອນ ເງິນທີ່ເຫຼືອຈຶ່ງເອົາໄປຕັດໜີ້',lns([`${M(r.capex)} ລ້ານ`])];
 case 'mcap':{return ['ລົງທຶນປົກກະຕິ (ຊື້ຊັບສິນ)','ຊື້ອຸປະກອນນ້ອຍໆ ທີ່ໃຊ້ໄດ້ຫຼາຍປີ ແລະ ຕ້ອງຊື້ທຸກປີ ເຊັ່ນ ໄອທີ, ຫ້ອງທົດລອງ, ໄຟຟ້າ-ນ້ຳປະປາ, Software. ບໍ່ຫຼຸດກຳໄລ ແຕ່ຫຼຸດເງິນສົດ. ແກ້ຕົວເລກໄດ້ທີ່ Assumption → ຕົ້ນທຶນທາງອ້ອມ',lns(Object.keys(r.f).map(f=>`${F[f]}: ${fm(r.f[f].mcap,0)} ຢວນ`).concat([`ລວມ ${fm(r.mcap,0)} ຢວນ`]))+`<div class="ln mini">ເງິນທີ່ເຫຼືອໄປຕັດໜີ້ = ກຳໄລສຸດທິ ${M(r.np)} − ລົງທຶນປົກກະຕິ ${M(r.mcap)} − Capex ${M(r.capex)} = ${M(Math.max(0,r.np-r.inv))} ລ້ານ</div>`]}
 case 'eq':return ['ເພີ່ມທຶນ','ເອົາຈາກ Assumption "ເພີ່ມທຶນ ຈາກຜູ້ຖືຫຸ້ນ" ຂອງປີ '+Y+'. ເງິນເພີ່ມທຶນ ເອົາໄປຕັດໜີ້ທັງໝົດ',lns([`${M(r.eq)} ລ້ານ`])];
 case 'repay':return ['ຕັດໜີ້',`(ກຳໄລສຸດທິ − ລົງທຶນປົກກະຕິ − Capex) × ${r.sweep}% (ຖ້າຕິດລົບ = 0) + ເພີ່ມທຶນ, ບໍ່ເກີນຍອດໜີ້. ຕັດຕາມ "ລຳດັບຕັດໜີ້" ໃນແຖບ ເງິນກູ້`,lns([`(${M(r.np)} − ${M(r.mcap)} − ${M(r.capex)}) × ${r.sweep}% = ${M(r.fromNp)}`+(r.eq?` · + ເພີ່ມທຶນ ${M(r.eq)}`:'')+` → ຕັດໄດ້ ${M(r.repay)} ລ້ານ`])+S.loans.map((l,i)=>r.pay[i]>0?`<div class="ln mini">· ${l.id}: ${M(r.pay[i])}</div>`:'').join('')];
 case 'draw':return ['ເບີກເງິນກູ້ໃໝ່','ວົງເງິນກູ້ໃໝ່ ທີ່ເລືອກເບີກໃນປີ '+Y+' (ແຖບ ເງິນກູ້)',S.loans.filter(l=>l.nw&&l.y===y&&l.amt>0).map(l=>`<div class="ln">${l.id}: ${M(l.amt)} ລ້ານ @${l.rate}%</div>`).join('')||lns(['ບໍ່ມີການເບີກໃນປີນີ້'])];
 case 'cash':return ['ເງິນສົດ ທ້າຍປີ','ເງິນສົດຕົ້ນປີ + ເບີກເງິນກູ້ໃໝ່ + ເພີ່ມທຶນ + ກຳໄລສຸດທິ − ລົງທຶນປົກກະຕິ − Capex − ຕັດໜີ້. ຕິດລົບ = ຕ້ອງຫາເງິນມາເພີ່ມ',lns([`${M(r.cash0)}${r.draw?' + '+M(r.draw):''}${r.eq?' + '+M(r.eq):''} ${r.np<0?'− '+M(-r.np):'+ '+M(r.np)} − ${M(r.mcap)} − ${M(r.capex)} − ${M(r.repay)} = ${M(r.cash)} ລ້ານ`])];
 case 'debt':return ['ລວມໜີ້ + ດອກເບ້ຍຄ້າງ','ຍອດຕົ້ນປີ (ລວມເງິນກູ້ໃໝ່ທີ່ເບີກ) − ຕັດໜີ້ໃນປີນີ້. ຄືນທຶນ = ປີທີ່ຍອດນີ້ເປັນ 0',lns([`${M(r.debt0)} − ${M(r.repay)} = ${M(r.debt)} ລ້ານ`])];
 case 'icr':return ['ICR (Interest Coverage)','EBIT ÷ ດອກເບ້ຍ: ກຳໄລພໍຈ່າຍດອກເບ້ຍຈັກເທົ່າ. ຕ່ຳກວ່າ 1.00x = ບໍ່ພໍຈ່າຍ · ເກນທົ່ວໄປ ≥ 1.50x',lns([`${M(r.ebit)} ÷ ${M(r.int)} = ${fm(r.icr,2)}x`])];
 case 'dscr':return ['DSCR (Debt Service Coverage)','(EBIT − ອາກອນ) ÷ (ດອກເບ້ຍ + ຕົ້ນທຶນທີ່ຕ້ອງຈ່າຍ). ເງິນສົດພໍຈ່າຍໜີ້ຕາມກຳນົດຈັກເທົ່າ · ເກນທົ່ວໄປ ≥ 1.20x',lns([`(${M(r.ebit)} − ${M(r.tax)}) ÷ (${M(r.int)} + ${M(r.reqT)}) = ${fm(r.dscr,2)}x`])];
 case 'req':return ['ຕົ້ນທຶນທີ່ຕ້ອງຈ່າຍ','ຍອດໜີ້ຕົ້ນປີ ÷ ອາຍຸເງິນກູ້ທີ່ເຫຼືອ (ປີ) ຂອງແຕ່ລະບັນຊີ. ປີສຸດທ້າຍ ຫຼື ເລີຍກຳນົດ = ຕ້ອງຈ່າຍທັງໝົດ',S.loans.map((l,i)=>r.req[i]>0?`<div class="ln">${l.id}: ${M(r.req[i])}</div>`:'').join('')+`<div class="ln sum">ລວມ ${M(r.reqT)} ລ້ານ</div>`];
 default:if(/^loan\d/.test(k)){const i=+k.slice(4),l=S.loans[i];return [l.id,`ຍອດຕົ້ນປີ − ສ່ວນທີ່ຕັດໃນປີນີ້${l.first?' (ດອກເບ້ຍຄ້າງ ຖືກຕັດກ່ອນໝູ່)':` (ອັດຕາ ${l.rate}%)`}`,lns([`${M(r.open[i])} − ${M(r.pay[i])} = ${M(r.loans[i])} ລ້ານ`])]}}
 return null}
const pop=document.createElement('div');pop.className='fm-pop';pop.hidden=true;document.body.appendChild(pop);
document.addEventListener('click',e=>{const td=e.target.closest('td.x');if(!td){if(!e.target.closest('.fm-pop'))pop.hidden=true;return}
 const x=explain(td.dataset.k,+td.dataset.y);if(!x){pop.hidden=true;return}
 pop.innerHTML=`<button class="pc" aria-label="ປິດ">×</button><div class="pt">${x[0]} · ${YL(+td.dataset.y)}${PF!=='all'&&!['int','tax','np','cash0','capex','mcap','repay','cash','debt','icr'].includes(td.dataset.k)&&!/^loan/.test(td.dataset.k)?' · '+F[PF]:''}</div><div class="pd">${x[1]}</div><div class="pf">${x[2]}</div>`;
 pop.hidden=false;const b=td.getBoundingClientRect(),w=pop.offsetWidth;pop.style.left=Math.max(8,Math.min(innerWidth-w-8,b.left+b.width/2-w/2))+scrollX+'px';pop.style.top=b.bottom+6+scrollY+'px';
 pop.querySelector('.pc').onclick=()=>pop.hidden=true});
addEventListener('keydown',e=>{if(e.key==='Escape')pop.hidden=true});

// ----- scenarios: saved in settings (key fm_scenarios); only admins can save -----
const snap=()=>JSON.parse(JSON.stringify({S:{...S,act:{}},SENS,NY}));
let SC=[],CUR=0;
function defScen(){const b=snap();return [{name:'ພື້ນຖານ',...b},{name:'ດີ',...JSON.parse(JSON.stringify(b)),SENS:{spx:8,cpx:-5,vol:10,ratio:0,oth:0}},{name:'ຮ້າຍ',...JSON.parse(JSON.stringify(b)),SENS:{spx:-8,cpx:5,vol:-10,ratio:0,oth:0}}]}
function drawScn(){$('#fm-scn').innerHTML=SC.map((s,i)=>`<button aria-pressed="${i===CUR}" data-i="${i}">${s.name}</button>`).join('')}
/* scenarios saved before repair was merged into maint and asset moved to cash flow */
const D0=v=>Array.isArray(v)?v[0]:v;
function migr(){for(const f in S.fac){const o=S.fac[f],d=DEF.fac[f];if(o.repair)delete o.repair;if(o.asset&&!o.mcap){o.mcap=o.asset;delete o.asset}
 /* figures from earlier defaults are replaced by the 11/12/2026 plan */
 if(!o.maint||[697070,398288,1522070,1244717].includes(+o.maint[0]))o.maint=[...d.maint];if(!o.mcap||[103943,726836,50339,44955].includes(+o.mcap[0]))o.mcap=[d.mcap]}}
function load(i){CUR=i;const s=JSON.parse(JSON.stringify(SC[i]));S={...s.S,act:{}};migr();SENS={spx:0,cpx:0,vol:0,ratio:0,oth:0,...s.SENS};NY=s.NY||6;
 document.querySelectorAll('#v-fm .sl input').forEach(r=>{r.value=SENS[r.dataset.k]||0;r.nextElementSibling.textContent=(r.value>0?'+':'')+r.value+'%'});drawScn();drawA();calc()}
$('#fm-scn').onclick=e=>{const b=e.target.closest('[data-i]');if(!b)return;SC[CUR]={...SC[CUR],...snap()};load(+b.dataset.i)};
$('#fm-scnNew').onclick=()=>{if(!SC.length)return;const n=prompt('ຊື່ Scenario ໃໝ່','Scenario '+(SC.length+1));if(!n)return;SC[CUR]={...SC[CUR],...snap()};SC.push({name:n.trim().slice(0,30),...snap()});load(SC.length-1)};
$('#fm-save').onclick=async()=>{if(!SC.length||!inited){$('#fm-msg').textContent='Model ຍັງໂຫຼດບໍ່ແລ້ວ, ຍັງບັນທຶກບໍ່ໄດ້';return}SC[CUR]={...SC[CUR],...snap()};const m=$('#fm-msg');m.textContent='ກຳລັງບັນທຶກ …';
 const {error}=await APP.sb.from('settings').upsert({key:'fm_scenarios',value:{list:SC,cur:CUR},updated_at:new Date().toISOString()});
 m.textContent=error?'ບັນທຶກບໍ່ສຳເລັດ: '+error.message:'ບັນທຶກແລ້ວ '+new Date().toLocaleTimeString('lo-LA',{hour:'2-digit',minute:'2-digit'});if(!error)APP.SET.fm_scenarios={list:SC,cur:CUR}};
let inited=false;
function init(){if(inited)return;inited=true;
 try{Y0=APP.S0.getFullYear();reset();
  const sv=APP.SET.fm_scenarios,ok=sv&&Array.isArray(sv.list)?sv.list.filter(s=>s&&s.S&&s.S.fac&&s.S.loans):[];
  if(ok.length){SC=ok.map((s,i)=>({...s,name:s.name||(i?'Scenario '+i:'ພື້ນຖານ')}));load(Math.min(sv.cur||0,SC.length-1))}else{SC=defScen();load(0)}}
 catch(err){console.error(err);inited=false;const m=$('#fm-msg');if(m)m.textContent='ໂຫຼດ Financial Model ບໍ່ສຳເລັດ: '+(err.message||err)}}
addEventListener('ls:data',init);
if(window.LS_READY)init(); // data may already be loaded before this script runs

})();
