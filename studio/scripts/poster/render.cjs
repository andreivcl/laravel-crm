// node scripts/poster/render.cjs <in.html> <out.jpg>
const {chromium}=require('playwright');const path=require('path');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920},deviceScaleFactor:2});
await p.goto('file://'+path.resolve(process.argv[2]));await p.evaluate(()=>document.fonts.ready);
console.log(await p.evaluate(()=>{const m=document.querySelector('main').getBoundingClientRect();return {bottom:m.bottom,over:[...document.querySelectorAll('main *')].filter(e=>e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).display!='inline').map(e=>e.className||e.tagName)}}));
await p.screenshot({path:process.argv[3],type:'jpeg',quality:95});await b.close()})();
