import * as esbuild from 'esbuild';import fs from 'node:fs';import crypto from 'node:crypto';
// Mã phiên bản theo nội dung: dữ liệu, texture và mô hình 3D tự làm mới bộ đệm khi thay đổi
const h=crypto.createHash('sha1'),walk=d=>{if(!fs.existsSync(d))return;for(const f of fs.readdirSync(d,{withFileTypes:true}).sort((a,b)=>a.name<b.name?-1:1)){const p=d+'/'+f.name;f.isDirectory()?walk(p):h.update(f.name).update(fs.readFileSync(p))}};
walk('public/data');walk('public/tiles');walk('public/textures');walk('public/models');const V=h.digest('hex').slice(0,8);
fs.rmSync('public/js',{recursive:true,force:true});
await esbuild.build({entryPoints:['web/app.js','web/router-worker.js','web/life-worker.js','web/google-deck.js'],bundle:true,splitting:true,format:'esm',minify:true,target:'es2022',outdir:'public/js',chunkNames:'c/[name]-[hash]',external:['/vendor/*'],define:{__V__:JSON.stringify(V)},logLevel:'warning'});
console.log('Đã dựng, phiên bản dữ liệu',V);
