(function(root){
const SK=['pts','reb','ast','tpm','stl','blk','tov'];
const LAB={pts:'Points',reb:'Rebounds',ast:'Assists',tpm:'3-pointers made',stl:'Steals',blk:'Blocks',tov:'Turnovers',pr:'Pts + Reb',pa:'Pts + Ast',ra:'Reb + Ast',pra:'Pts + Reb + Ast',stocks:'Steals + Blocks'};
const COMBO={pr:['pts','reb'],pa:['pts','ast'],ra:['reb','ast'],pra:['pts','reb','ast'],stocks:['stl','blk']};
function rng(seed){let a=seed>>>0;return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function mkNorm(r){return function(){let u=0,v=0;while(!u)u=r();v=r();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)}}
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function pct(sorted,q){const i=(sorted.length-1)*q,lo=Math.floor(i),hi=Math.ceil(i);return sorted[lo]+(sorted[hi]-sorted[lo])*(i-lo)}
function amer(p){if(p<=0)return null;if(p>=1)return null;return p>=0.5?Math.round(-100*p/(1-p)):Math.round(100*(1-p)/p)}
function summarize(vals,line){
  const n=vals.length,s=Float64Array.from(vals).sort();let sum=0;for(const v of vals)sum+=v;const mean=sum/n;let ss=0;for(const v of vals)ss+=(v-mean)**2;
  let over=0,under=0,push=0;if(line!=null)for(const v of vals){if(v>line)over++;else if(v<line)under++;else push++}
  const mx=s[n-1],bins={};for(const v of vals)bins[v]=(bins[v]||0)+1;
  return{n,mean,sd:Math.sqrt(ss/n),median:pct(s,.5),p10:pct(s,.1),p25:pct(s,.25),p75:pct(s,.75),p90:pct(s,.9),min:s[0],max:mx,over:over/n,under:under/n,push:push/n,bins}
}
function teamExp(D,A,B,aHome){
  const a=D.teams[A],b=D.teams[B];
  const offA=.6*a.off+.4*a.offS,dfA=.6*a.dfn+.4*a.dfnS,offB=.6*b.off+.4*b.offS,dfB=.6*b.dfn+.4*b.dfnS;
  const gp=(a.pace+b.pace)/2;
  const ea=((offA/a.pace)+(dfB/b.pace))/2*gp,eb=((offB/b.pace)+(dfA/a.pace))/2*gp;
  const h=1.3;return{ea:ea+(aHome?h:-h),eb:eb+(aHome?-h:h),gp}
}
function simGame(D,away,home,N,seed){
  const r=rng(seed||(Math.random()*4294967296)),nz=mkNorm(r);
  const {ea,eb,gp}=teamExp(D,away,home,false);// away is A
  const e=teamExp(D,away,home,false);
  const A=[],B=[],M=[],T=[];let win=0;
  for(let i=0;i<N;i++){const pf=1+.035*nz();const a=e.ea*pf+9.5*nz(),b=e.eb*pf+9.5*nz();A.push(Math.round(a));B.push(Math.round(b));M.push(Math.round(a-b));T.push(Math.round(a+b));if(a>b)win++}
  return{away,home,expAway:e.ea,expHome:e.eb,winAway:win/N,A,B,M,T}
}
function blend(o){return .35*o.sea+.4*o.l10+.25*o.l5}
function simPlayer(D,P,stat,N,opt){
  opt=opt||{};const r=rng(opt.seed||(Math.random()*4294967296)),nz=mkNorm(r);
  const parts=COMBO[stat]||[stat];
  const opp=opt.opp,home=!!opt.home,b2b=!!opt.b2b,outs=(opt.out||[]).map(n=>D.players.find(p=>p.n===n&&p.t===P.t)).filter(Boolean);
  const O=D.teams[opp],T=D.teams[P.t],L=D.league;
  const e=home?teamExp(D,opp,P.t,false):teamExp(D,P.t,opp,true);
  const myExp=home?e.eb:e.ea;
  const mpBlend=.3*P.mp+.4*P.mp10+.3*P.mp5;
  const logs=P.logs,n=logs.length;
  const w=logs.map((_,i)=>Math.pow(.92,n-1-i)),W=w.reduce((a,b)=>a+b,0);
  const mpl=logs.map(l=>l[0]);const mpMean=mpl.reduce((a,b)=>a+b,0)/n;
  const sdMin=Math.max(2.4,Math.sqrt(mpl.reduce((a,b)=>a+(b-mpMean)**2,0)/n));
  const idx={pts:1,reb:2,ast:3,tpm:4,stl:5,blk:6,tov:7};
  const info={};
  // per-stat prepared
  const prep={};let share=0;const spm=new Map((P.sp||[]).map(x=>[x.n,x]));const spOuts=[],genOuts=[];
  for(const o of outs){const x=spm.get(o.n);if(x&&x.wo.g>=2&&x.w.g>=2)spOuts.push(x);else genOuts.push(o)}
  for(const o of genOuts)share+=o.usg*o.mp/4800;share=Math.min(share,.45);
  let minShift=0;for(const x of spOuts){const wt=x.wo.g/(x.wo.g+4);minShift+=wt*(x.wo.min-x.w.min)}
  minShift=clamp(minShift,-6,8);
  const spF=k=>{let f=1;for(const x of spOuts){if(x.w[k]==null||x.w.min<=0||x.wo.min<=0)continue;const wt=x.wo.g/(x.wo.g+4);const a=x.w[k]/x.w.min,b=x.wo[k]/x.wo.min;if(a>0)f*=1+wt*(b/a-1)}return clamp(f,.8,1.35)};
  for(const k of parts){
    const mu=blend({sea:P.sea[k],l10:P.l10[k],l5:P.l5[k]});
    const rate=mu/Math.max(mpBlend,1);
    // residuals from logs
    let sr=0,sm=0;for(let i=0;i<n;i++){sr+=w[i]*logs[i][idx[k]];sm+=w[i]*logs[i][0]}
    const lr=sr/sm;let res=logs.map(l=>l[idx[k]]-l[0]*lr);const rm=res.reduce((a,b,i)=>a+b*w[i],0)/W;res=res.map(x=>x-rm);
    // opponent factor
    const allowedF=O.allowed[k]/L.allowed[k]-1;const posF=O.pos[P.pos][k]/L.pos[k][P.pos]-1;
    let oF=k==='pts'?1+.5*(.3*posF):1+.5*(.6*allowedF+.4*posF);
    const vol=((k==='pts'||k==='ast'||k==='tpm'||k==='tov')?1+.45*share/(1-share):(k==='reb'?1+.25*share/(1-share):1))*(['pts','reb','ast','tpm'].includes(k)?spF(k):1);
    prep[k]={rate,res,oF,vol:vol*((opt.scale&&opt.scale[k])||1),k};info[k]={base:mu,oppFactor:oF,usageBoost:vol,ratePerMin:rate}
  }
  const vals=new Array(N);let mSum=0,paceSum=0,blowSum=0;
  for(let s=0;s<N;s++){
    const pf=1+.035*nz();
    const myScore=myExp*pf+9.5*nz(),oppScore=(home?e.ea:e.eb)*pf+9.5*nz();
    const margin=Math.abs(myScore-oppScore),bl=Math.min(1,Math.max(0,margin-15)/25);
    const bf=mpBlend>=26?1-.2*bl:1+.12*bl;
    let m=mpBlend*bf*(b2b?.96:1)+1.5*genOuts.length+minShift+sdMin*nz();m=clamp(m,0,44);
    const gi=(()=>{let u=r()*W,acc=0;for(let i=0;i<n;i++){acc+=w[i];if(u<=acc)return i}return n-1})();
    const scoreR=Math.pow(myScore/T.offS,.8),paceR=pf*(e.gp/T.pace);
    let tot=0;
    for(const k of parts){
      const q=prep[k];let tf=(k==='pts'||k==='ast'||k==='tpm')?scoreR:(k==='reb'?Math.pow(paceR,.7):(k==='blk'?Math.pow(paceR,.5):Math.pow(paceR,.8)));
      const restF=b2b?.97:1;
      const mean=m*q.rate*q.oF*q.vol*tf*restF*Math.exp(.04*nz());
      const x=mean+q.res[gi]*Math.sqrt(m/Math.max(mpBlend,1))*.95;
      tot+=Math.max(0,Math.round(x))
    }
    vals[s]=m<1?0:tot;mSum+=m;paceSum+=paceR;blowSum+=bl
  }
  const sum=summarize(vals,opt.line);sum.avgMin=mSum/N;sum.avgPace=paceSum/N;sum.share=share;sum.spUsed=spOuts.map(x=>x.n);sum.info=info;sum.vals=vals;sum.myExp=myExp;
  return sum
}
const api={simPlayer,simGame,summarize,amer,LAB,COMBO,SK,teamExp};
if(typeof module!=='undefined')module.exports=api;else root.SIM=api;
})(typeof window!=='undefined'?window:globalThis);
