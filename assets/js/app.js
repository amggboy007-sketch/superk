const SUPABASE_URL='https://tataeikxoymbnvwxnwvx.supabase.co';
const INTERVAL_LABELS={'1min':'1m','5min':'5m','15min':'15m','30min':'30m','1h':'1H','4h':'4H','1day':'1D'};
let interval='5min', candles=[], lastAnalysis=null, toastTimer;
const $=id=>document.getElementById(id);
const fmt=(n,d=2)=>Number(n).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
function notify(msg){const el=$('toast');el.textContent=msg;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2600)}
function setConnection(ok,label){$('connection-label').textContent=label;$('connection-label').parentElement.classList.toggle('live',ok)}
function ema(values,period){const k=2/(period+1);let out=[],prev=null;for(const v of values){prev=prev===null?v:v*k+prev*(1-k);out.push(prev)}return out}
function calculateIndicators(rows){
 const tp=rows.map(c=>(c.high+c.low+c.close)/3),cciSeries=[];
 for(let i=19;i<tp.length;i++){const slice=tp.slice(i-19,i+1),mean=slice.reduce((a,b)=>a+b,0)/20,dev=slice.reduce((a,b)=>a+Math.abs(b-mean),0)/20;cciSeries.push(dev===0?0:(tp[i]-mean)/(.015*dev))}
 const closes=rows.map(c=>c.close),e12=ema(closes,12),e26=ema(closes,26),macd=e12.map((v,i)=>v-e26[i]),signal=ema(macd,9),hist=macd.map((v,i)=>v-signal[i]);
 return {cci:cciSeries.at(-1),macd:macd.at(-1),signal:signal.at(-1),hist:hist.at(-1)};
}
function setSignal(el,text,kind){el.textContent=text;el.className='signal-chip '+kind}
function renderIndicators(){
 if(candles.length<35){$('data-state').textContent='ข้อมูลแท่งเทียนไม่เพียงพอ';return}
 const x=calculateIndicators(candles),cci=x.cci,macdUp=x.macd>x.signal,cciBull=cci>0,cciBear=cci<0;
 $('cci-value').textContent=fmt(cci,1);$('cci-description').textContent=cci>100?'แรงซื้อค่อนข้างสูง':cci< -100?'แรงขายค่อนข้างสูง':'CCI อยู่ในช่วงกลาง';
 const pct=Math.max(0,Math.min(100,(cci+200)/4));$('cci-meter').style.left=pct+'%';
 setSignal($('cci-state'),cci>100?'เหนือ +100':cci< -100?'ต่ำกว่า -100':cciBull?'บวก':'ลบ',cciBull?'bull':cciBear?'bear':'neutral');
 $('macd-value').textContent=fmt(x.macd,3);$('macd-description').textContent='Signal '+fmt(x.signal,3)+' · Histogram '+fmt(x.hist,3);
 $('macd-line').style.width=Math.min(100,Math.abs(x.macd)*10)+'%';$('signal-line').style.width=Math.min(100,Math.abs(x.signal)*10)+'%';$('hist-line').style.width=Math.min(100,Math.abs(x.hist)*30)+'%';
 setSignal($('macd-state'),macdUp?'MACD เหนือ Signal':'MACD ต่ำกว่า Signal',macdUp?'bull':'bear');
 $('summary-cci').textContent=cci>100?'แรงซื้อเด่น':cci< -100?'แรงขายเด่น':cciBull?'โมเมนตัมบวก':'โมเมนตัมลบ';$('summary-cci').className=cciBull?'bull':'bear';
 $('summary-macd').textContent=macdUp?'โมเมนตัมขาขึ้น':'โมเมนตัมขาลง';$('summary-macd').className=macdUp?'bull':'bear';
 const agree=cciBull===macdUp;$('summary-overall').textContent=agree?(cciBull?'เอนเอียงทางขาขึ้น':'เอนเอียงทางขาลง'):'สัญญาณยังไม่สอดคล้องกัน';$('summary-overall').className=agree?(cciBull?'bull':'bear'):'neutral';
 $('summary-note').textContent='คำนวณจาก '+candles.length+' แท่ง · '+INTERVAL_LABELS[interval]+' · ใช้แท่งเทียนล่าสุดที่ได้รับจาก Twelve Data';
 $('analyze-btn').disabled=false;lastAnalysis={...x,interval,price:candles.at(-1).close,time:candles.at(-1).datetime};
}
async function loadMarket(){
 $('refresh-btn').disabled=true;$('data-state').textContent='กำลังดึงข้อมูล…';setConnection(false,'กำลังเชื่อมต่อ');
 try{
  const url=SUPABASE_URL+'/functions/v1/market-data?symbol=XAU/USD&interval='+encodeURIComponent(interval)+'&outputsize=150';
  const res=await fetch(url,{headers:{'Accept':'application/json'}});
  const data=await res.json();if(!res.ok)throw new Error(data.error||data.message||'เรียกข้อมูลตลาดไม่สำเร็จ');
  if(!Array.isArray(data.values)||!data.values.length)throw new Error(data.error||'ไม่พบข้อมูล OHLC');
  candles=data.values.map(v=>({datetime:v.datetime,open:+v.open,high:+v.high,low:+v.low,close:+v.close})).filter(c=>Object.values(c).slice(1).every(Number.isFinite)).reverse();
  const last=candles.at(-1),prev=candles.at(-2);$('current-price').textContent=fmt(last.close,2);const delta=last.close-prev.close,change=delta/prev.close*100;
  $('price-change').textContent=(delta>=0?'+':'')+fmt(delta,2)+' ('+(change>=0?'+':'')+fmt(change,2)+'%)';$('price-change').className='price-change '+(delta>=0?'bull':'bear');
  $('updated-at').textContent=new Date().toLocaleTimeString('th-TH',{hour:'2-digit',minute:'2-digit',second:'2-digit'});$('data-state').textContent='รับข้อมูลแล้ว · '+candles.length+' แท่ง';
  $('tv-fallback').style.display='none';setConnection(true,'ข้อมูลพร้อมใช้งาน');renderIndicators();
 }catch(err){$('data-state').textContent=err.message;setConnection(false,'ข้อมูลยังไม่พร้อม');$('current-price').textContent='—';$('price-change').textContent='ไม่สามารถโหลดราคาได้';$('price-change').className='price-change neutral';$('summary-note').textContent=err.message+' · ตรวจสอบการตั้งค่า Twelve Data / Supabase';$('analyze-btn').disabled=true;notify(err.message)}
 finally{$('refresh-btn').disabled=false}
}
async function runAnalysis(){
 if(!lastAnalysis)return;const btn=$('analyze-btn'),out=$('ai-result');btn.disabled=true;btn.textContent='กำลังวิเคราะห์…';out.textContent='กำลังส่งข้อมูล Indicator และราคาไปยัง AI…';
 try{
  const res=await fetch(SUPABASE_URL+'/functions/v1/ai-analysis',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(lastAnalysis)});
  const data=await res.json();if(!res.ok)throw new Error(data.error||'AI ยังไม่พร้อมใช้งาน');
  out.textContent=data.analysis||data.output||'AI ไม่ได้ส่งผลวิเคราะห์กลับมา';saveHistory(out.textContent);
 }catch(err){out.textContent='ยังไม่สามารถเรียก AI ได้: '+err.message+'\n\nระบบ Indicator ยังคำนวณจากข้อมูลราคาได้ตามปกติ กรุณาตั้งค่า OPENAI_API_KEY ใน Supabase Secrets เพื่อเปิด AI Analysis';notify('AI ยังไม่พร้อมใช้งาน')}
 finally{btn.disabled=false;btn.innerHTML='วิเคราะห์ตลาดตอนนี้ <span>→</span>'}
}
function saveHistory(text){const list=JSON.parse(localStorage.getItem('gold-analysis-history')||'[]');list.unshift({time:new Date().toLocaleString('th-TH'),interval:INTERVAL_LABELS[interval],text});localStorage.setItem('gold-analysis-history',JSON.stringify(list.slice(0,15)));renderHistory()}
function renderHistory(){const list=JSON.parse(localStorage.getItem('gold-analysis-history')||'[]');$('history-list').innerHTML=list.length?list.map(x=>'<div class="history-entry"><time>'+escapeHtml(x.time)+' · '+escapeHtml(x.interval)+'</time><b>'+escapeHtml(x.text.slice(0,170))+'</b></div>').join(''):'<p class="empty-state">ยังไม่มีประวัติการวิเคราะห์ในอุปกรณ์นี้</p>'}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
document.querySelectorAll('[data-interval]').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('[data-interval]').forEach(x=>x.classList.remove('active'));b.classList.add('active');interval=b.dataset.interval;loadMarket()}));
$('refresh-btn').addEventListener('click',loadMarket);$('analyze-btn').addEventListener('click',runAnalysis);$('clear-history').addEventListener('click',()=>{localStorage.removeItem('gold-analysis-history');renderHistory();notify('ล้างประวัติแล้ว')});
document.querySelectorAll('.nav-item').forEach(a=>a.addEventListener('click',()=>{document.querySelectorAll('.nav-item').forEach(x=>x.classList.remove('active'));a.classList.add('active')}));
customElements.whenDefined('tv-mini-chart').then(()=>setTimeout(()=>{$('tv-fallback').style.display='none'},1800)).catch(()=>{});\nrenderHistory();loadMarket();