const http=require('http'),fs=require('fs'),path=require('path')
const root=path.join(__dirname,'out')
http.createServer((req,res)=>{
 const name=decodeURIComponent(req.url.split('?')[0])
 const file=path.resolve(root,'.'+(name==='/'?'/index.html':name))
 if(!file.startsWith(root+path.sep)||!fs.statSync(file,{throwIfNoEntry:false})?.isFile()){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type',({'.html':'text/html; charset=utf-8','.css':'text/css','.js':'application/javascript','.wasm':'application/wasm','.png':'image/png','.woff2':'font/woff2','.svg':'image/svg+xml','.txt':'text/plain'})[path.extname(file)]||'application/octet-stream')
 fs.createReadStream(file).pipe(res)
}).listen(Number(process.env.PORT||3020),'localhost',()=>console.log('DermaBridge pronto'))
