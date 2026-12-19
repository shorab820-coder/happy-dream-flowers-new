
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
async function sign(value,secret){
const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
const sig=await crypto.subtle.sign("HMAC",key,new TextEncoder().encode(value));
return btoa(String.fromCharCode(...new Uint8Array(sig))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
}
async function authorized(req,env){
const token=(req.headers.get("Authorization")||"").replace(/^Bearer\s+/i,"");
if(!token||!env.ADMIN_PASSWORD||!env.SESSION_SECRET)return false;
const [exp,sig]=token.split(".");
if(!exp||Number(exp)<Date.now())return false;
return (await sign(exp,env.SESSION_SECRET))===sig;
}
export async function onRequest({request,env}){
try{
if(!env.DB)return json({error:"Database binding DB is not configured."},503);
const url=new URL(request.url),path=url.pathname.replace(/^\/api/,""),method=request.method;
if(path==="/login"&&method==="POST"){
const {password}=await request.json();
if(!env.ADMIN_PASSWORD||password!==env.ADMIN_PASSWORD)return json({error:"Incorrect password"},401);
const exp=String(Date.now()+12*60*60*1000);
return json({token:exp+"."+await sign(exp,env.SESSION_SECRET)});
}
if(path==="/products"&&method==="GET"){
const {results}=await env.DB.prepare("SELECT id,name,price,description,image_url,available FROM products ORDER BY created_at DESC").all();
return json({products:results||[]});
}
const auth=await authorized(request,env);
if(!auth)return json({error:"Please log in again."},401);
if(path==="/upload"&&method==="POST"){
if(!env.IMAGES)return json({error:"R2 binding IMAGES is not configured."},503);
const form=await request.formData(),file=form.get("file");
if(!file||!file.type.startsWith("image/"))return json({error:"Please choose an image file."},400);
if(file.size>8*1024*1024)return json({error:"Image must be 8 MB or smaller."},400);
const key=Date.now()+"-"+crypto.randomUUID()+"."+((file.type.split("/")[1]||"jpg").replace("jpeg","jpg"));
await env.IMAGES.put(key,file.stream(),{httpMetadata:{contentType:file.type}});
const base=env.PUBLIC_IMAGE_BASE_URL;
if(!base)return json({error:"Set PUBLIC_IMAGE_BASE_URL to your public R2/custom domain."},503);
return json({url:base.replace(/\/$/,"")+"/"+key});
}
if(path==="/products"&&method==="POST"){
const p=await request.json();
if(!p.name||!Number.isFinite(Number(p.price)))return json({error:"Product name and valid price are required."},400);
const id=crypto.randomUUID();
await env.DB.prepare("INSERT INTO products(id,name,price,description,image_url,available,created_at) VALUES(?,?,?,?,?,?,?)").bind(id,p.name,Number(p.price),p.description||"",p.image_url||"",p.available===false?0:1,new Date().toISOString()).run();
return json({id});
}
if(path.startsWith("/products/")){
const id=decodeURIComponent(path.split("/")[2]);
if(method==="PUT"){
const p=await request.json();
const old=await env.DB.prepare("SELECT * FROM products WHERE id=?").bind(id).first();
if(!old)return json({error:"Product not found"},404);
await env.DB.prepare("UPDATE products SET name=?,price=?,description=?,image_url=?,available=? WHERE id=?").bind(p.name??old.name,Number(p.price??old.price),p.description??old.description,p.image_url??old.image_url,p.available===undefined?old.available:(p.available?1:0),id).run();
return json({ok:true});
}
if(method==="DELETE"){
await env.DB.prepare("DELETE FROM products WHERE id=?").bind(id).run();
return json({ok:true});
}
}
return json({error:"Not found"},404);
}catch(e){return json({error:e.message||"Server error"},500);}
}
