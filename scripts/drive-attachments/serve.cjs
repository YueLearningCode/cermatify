const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),zlib=require('node:zlib');
const root=path.resolve('build/drive-attachments/web');
if(!fs.existsSync(path.join(root,'main.dart.js')))throw new Error('Build the isolated temporary attachment preview first.');
const types={'.html':'text/html; charset=utf-8','.js':'application/javascript','.json':'application/json','.wasm':'application/wasm',
  '.ttf':'font/ttf','.otf':'font/otf','.woff2':'font/woff2','.png':'image/png','.jpeg':'image/jpeg','.jpg':'image/jpeg','.svg':'image/svg+xml'};
http.createServer((req,res)=>{
  let name;try{name=decodeURIComponent(new URL(req.url,'http://localhost').pathname);}catch{res.writeHead(400);res.end();return;}
  const file=path.resolve(root,'.'+(name==='/'?'/index.html':name));
  if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);res.end();return;}
  const bytes=fs.readFileSync(file),gzip=/gzip/.test(req.headers['accept-encoding']??'')&&/\.(js|html|json|wasm|ttf)$/.test(file);
  res.writeHead(200,{'Content-Type':types[path.extname(file)]??'application/octet-stream','Cache-Control':'no-store',
    ...(gzip?{'Content-Encoding':'gzip'}:{})});res.end(gzip?zlib.gzipSync(bytes):bytes);
}).listen(51834,'127.0.0.1',()=>console.log('Local attachment preview: http://localhost:51834 (demo emulators and private Drive).'));
