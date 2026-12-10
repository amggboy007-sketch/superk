// TradingView widgets are hosted by TradingView and provide their own market data.
// This site intentionally does not call market-data APIs or attempt to extract widget data.
document.querySelectorAll('.nav-item').forEach(link=>{
  link.addEventListener('click',()=>{
    document.querySelectorAll('.nav-item').forEach(item=>item.classList.remove('active'));
    link.classList.add('active');
  });
});
