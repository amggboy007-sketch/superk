// TradingView widgets provide the chart and technical signals. No market-data API is used.
// Paper trades are local simulations. Entry/exit prices are entered by the user from the visible chart.
const $=id=>document.getElementById(id);
const KEY='gold-paper-trades-v1';
let trades=loadTrades();
function loadTrades(){try{return JSON.parse(localStorage.getItem(KEY)||'[]')}catch{return []}}
function persist(){localStorage.setItem(KEY,JSON.stringify(trades));render()}
function money(n){return Number(n).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})}
function stamp(){return new Date().toLocaleString('th-TH',{dateStyle:'short',timeStyle:'short'})}
function toast(s){const el=$('toast');el.textContent=s;el.classList.add('show');setTimeout(()=>el.classList.remove('show'),2200)}
function escapeHTML(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function pnl(t,exit){return (exit-t.entry)*(t.side==='BUY'?1:-1)*t.size}
function render(){
 const open=trades.filter(t=>t.status==='OPEN'),closed=trades.filter(t=>t.status==='CLOSED');
 const total=closed.reduce((s,t)=>s+t.pnl,0);
 $('open-count').textContent=open.length;$('closed-pnl').textContent=money(total)+' USD';$('closed-pnl').className=total>0?'positive':total<0?'negative':'';
 $('open-trades-list').innerHTML=open.length?open.slice().reverse().map(t=>'<article class="trade-row"><div class="trade-main"><span class="side-pill '+t.side.toLowerCase()+'">'+t.side+'</span><div><b>'+money(t.entry)+'</b><small>'+escapeHTML(t.opened)+' · '+money(t.size)+' oz</small></div></div><button class="close-trade" data-close="'+t.id+'">ปิดสถานะ</button></article>').join(''):'<p class="empty-state">ยังไม่มีสถานะจำลอง</p>';
 $('closed-trades-list').innerHTML=closed.length?closed.slice().reverse().slice(0,30).map(t=>'<article class="trade-row closed-row"><div class="trade-main"><span class="side-pill '+t.side.toLowerCase()+'">'+t.side+'</span><div><b>'+money(t.entry)+' → '+money(t.exit)+'</b><small>'+escapeHTML(t.closed)+' · '+money(t.size)+' oz</small></div></div><strong class="'+(t.pnl>=0?'positive':'negative')+'">'+(t.pnl>0?'+':'')+money(t.pnl)+' USD</strong></article>').join(''):'<p class="empty-state">ยังไม่มีรายการที่ปิด</p>';
 document.querySelectorAll('[data-close]').forEach(btn=>btn.addEventListener('click',()=>closeTrade(btn.dataset.close)));
}
function openTrade(side){
 const entry=Number($('entry-price').value),size=Number($('trade-size').value);
 if(!Number.isFinite(entry)||entry<=0){toast('กรุณากรอกราคาเข้าจากกราฟก่อน');$('entry-price').focus();return}
 if(!Number.isFinite(size)||size<=0){toast('ขนาดสัญญาต้องมากกว่า 0');return}
 trades.push({id:Date.now().toString(36)+Math.random().toString(36).slice(2,7),side,entry,size,opened:stamp(),status:'OPEN'});
 persist();toast('บันทึกสถานะ '+side+' จำลองแล้ว');
}
function closeTrade(id){
 const t=trades.find(x=>x.id===id);if(!t)return;
 const raw=prompt('กรอกราคาปิดจากกราฟ TradingView (XAU/USD)');
 if(raw===null)return;
 const exit=Number(raw);if(!Number.isFinite(exit)||exit<=0){toast('ราคาปิดไม่ถูกต้อง');return}
 t.exit=exit;t.closed=stamp();t.pnl=pnl(t,exit);t.status='CLOSED';persist();toast('ปิดสถานะแล้ว · '+(t.pnl>=0?'+':'')+money(t.pnl)+' USD');
}
$('buy-btn').addEventListener('click',()=>openTrade('BUY'));
$('sell-btn').addEventListener('click',()=>openTrade('SELL'));
$('clear-trades').addEventListener('click',()=>{if(confirm('ลบประวัติ Paper Trading ทั้งหมดในอุปกรณ์นี้หรือไม่?')){trades=[];persist();toast('ล้างประวัติแล้ว')}});
document.querySelectorAll('.nav-item').forEach(link=>link.addEventListener('click',()=>{document.querySelectorAll('.nav-item').forEach(x=>x.classList.remove('active'));link.classList.add('active')}));
render();
