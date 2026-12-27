const http=require('node:http');
const pool=new (require('pg').Pool)({connectionString:process.env.DATABASE_URL,max:5});
const query=(sql,args)=>pool.query(sql,args);
const limits=new Map();
setInterval(()=>limits.clear(),60000).unref();
const origin='https://fairy-ring.onrender.com';
async function serve(req,res){
 const send=(code,value)=>{res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(value))};
 if(req.url==='/health')return send(200,true);
 if(req.url!=='/echoes')return send(404,false);
 res.setHeader('Access-Control-Allow-Origin',origin);
 res.setHeader('Access-Control-Allow-Headers','Content-Type');
 res.setHeader('Access-Control-Allow-Methods','GET, POST, OPTIONS');
 if(req.method==='OPTIONS')return send(204,null);
 if(req.method==='GET'){
 const result=await query(`select p.id,p.name,p.topic,p.body as text,
 (select count(*)::int from hearts where post=p.id) as hearts,
 (select coalesce(json_agg(json_build_object('name',r.name,'text',r.body) order by r.id),'[]') from echoes r where r.parent=p.id) as replies
 from echoes p where parent is null order by p.id desc limit 100`);
 return send(200,result.rows)
 }
 if(req.method!=='POST'||req.headers.origin!==origin||req.headers['content-type']!=='application/json')return send(403,false);
 const ip=(req.headers['x-forwarded-for']||req.socket.remoteAddress).split(',').at(-1);
 let raw='';req.setEncoding('utf8');
 for await(const part of req){raw+=part;if(raw.length>4096)return send(413,false)}
 let data;try{data=JSON.parse(raw)}catch{return send(400,false)}
 const {name,text,topic,parent=null,heart,token,liked}=data||{};
 const count=limits.get(ip)||0;if(count>=40)return send(429,false);limits.set(ip,count+1);
 const validId=v=>typeof v==='string'&&/^[1-9][0-9]{0,15}$/.test(v);
 if(validId(heart)&&typeof token==='string'&&/^[a-f0-9-]{36}$/.test(token)&&typeof liked==='boolean'){
 await query(liked?'insert into hearts(post,visitor) select id,$2 from echoes where id=$1 and parent is null on conflict do nothing':'delete from hearts where post=$1 and visitor=$2',[heart,token]);
 return send(200,true)
 }
 const good=(s,n)=>typeof s==='string'&&s.trim()&&s.length<=n&&!s.includes('\0');
 if(!good(name,20)||!good(text,300)||(parent===null?!['故事猜想','探索发现','民俗闲谈'].includes(topic):!validId(parent)))return send(400,false);
 const result=await query('insert into echoes(name,body,topic,parent) select $1,$2,$3,$4::bigint where $4::bigint is null or exists(select 1 from echoes where id=$4 and parent is null) returning id',[name.trim(),text.trim(),parent?null:topic,parent]);
 return send(result.rowCount?201:400,result.rows[0])
}
query(`create table if not exists echoes(id bigserial primary key,name text not null,body text not null,topic text,parent bigint references echoes(id) on delete cascade,created timestamptz default now());
create index if not exists echo_parent on echoes(parent,id);
create table if not exists hearts(post bigint references echoes(id) on delete cascade,visitor text,primary key(post,visitor))`).then(()=>{
http.createServer((req,res)=>serve(req,res).catch(e=>{console.error(e.code);res.writeHead(500);res.end()})).listen(process.env.PORT||3000,'0.0.0.0')
});
