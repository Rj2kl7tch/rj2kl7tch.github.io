// Phone alerts: node alerts.js <page.html>  (run from site/). Loads the built page headless, compares with alertstate.json,
// prints the alert text (empty = nothing new) to alerts.txt and saves the new state.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
(async()=>{const page=path.resolve(process.argv[2]||'index.html');let prev={};try{prev=JSON.parse(fs.readFileSync('alertstate.json','utf8'))}catch(e){}
const b=await chromium.launch();const p=await b.newPage();p.on('pageerror',e=>console.error('page error',e.message));
await p.goto('file://'+page+'#home');await p.waitForTimeout(2500);
const r=await p.evaluate(pr=>window.ALERTS(pr),prev);await b.close();
fs.writeFileSync('alertstate.json',JSON.stringify(r.state));fs.writeFileSync('alerts.txt',r.lines.join('\n'));
console.log(r.lines.length?r.lines.join('\n'):'(no new alerts)')})().catch(e=>{console.error(e);process.exit(1)});
