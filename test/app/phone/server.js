// the old tests' stand-in, answering the new app's requests instead
(() => {
  const K='MOCK-SERVER', load=()=>JSON.parse(localStorage.getItem(K)||'{}'), put=(o)=>localStorage.setItem(K,JSON.stringify(o)), U='data/users/u1/';
  localStorage.setItem('scoreboard-in','1');
  const M=window.MOCK={off:localStorage.getItem('MOCK-OFF')==='1',writes:0,saves:[],asked:[],load,put,fail:false};
  M.setOff=(v)=>{M.off=v;localStorage.setItem('MOCK-OFF',v?'1':'0');if(!v)window.dispatchEvent(new Event('online'));};
  const real=(p)=>p==='app/main'?U+'app':U+'lists/'+p, back=(k)=>k===U+'app'?'app/main':k.slice((U+'lists/').length), wait=(ms)=>new Promise(r=>setTimeout(r,ms));
  const V='MOCK-V', ver=()=>+(localStorage.getItem(V)||1), f0=window.fetch.bind(window);
  window.fetch=async(u,o)=>{
    u=String(u.url||u); if(!u.startsWith('/api/'))return f0(u,o); await wait(30); if(M.off)throw new TypeError('offline');
    const J=(x,s=200)=>new Response(JSON.stringify(x),{status:s}), b=o&&o.body?JSON.parse(o.body):{};
    if(u.startsWith('/api/pull')){const d=load();return J({v:ver(),docs:+u.split('since=')[1]>=ver()?[]:Object.keys(d).filter(k=>k.startsWith(U)).map(k=>[back(k),d[k]]),sleep:null});}
    if(u==='/api/push'){if(o.body.includes('undefined'))return J({error:'x'},400);const d=load(),from=ver();b.docs.forEach(q=>{M.writes++;const k=real(q.p);if(q.gone)delete d[k];else if(q.all)d[k]=q.all;else{d[k]={...(d[k]||{}),...q.set};(q.cut||[]).forEach(c=>delete d[k][c]);}});put(d);localStorage.setItem(V,from+b.docs.length);return J({from,v:from+b.docs.length});}
    if(u==='/api/hello')return J({set:true,in:true,key:'9Zq4',model:'claude-sonnet-5-6',models:[],cost:0});
    M.asked.push(u); return M.fail?J({error:'busy',say:'busy'},502):J({got:{name:'Chicken burrito bowl',calories:850,protein:48,carbs:92,saturated:9,unsaturated:21,serving:'1 bowl',unit:'bowl',units:'bowls',grams:500,count:1}});
  };
  const c=HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click=function(){if(this.download)M.saves.push({filename:this.download,href:this.href});else c.call(this);};
  Object.defineProperty(Navigator.prototype,'canShare',{value:undefined,configurable:true});
})();
