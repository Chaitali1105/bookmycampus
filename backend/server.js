const db=require('./db');
const express=require('express');
const jwt=require('jsonwebtoken');
const app=express();
const init=require('./init');
let ready=false;
async function start(){
 try{await init();ready=true}
 catch(e){console.error('Database initialization:',e.code);setTimeout(start,10000)}
}
start();
app.set('trust proxy',1);
app.use(require('cors')({origin:['https://bookmycampus-three.vercel.app','https://campus-booking-resource-mgmt-system.vercel.app','http://localhost:5173']}));
app.use(express.json({limit:'32kb'}));
app.get('/health',(req,res)=>res.json({status:'running',ready}));
app.get('/ready',async(req,res)=>{
 try{
  if(!ready) throw Error();
  const [[counts]]=await db.query('SELECT (SELECT COUNT(*) FROM resources) AS resources,(SELECT COUNT(*) FROM timetable) AS timetable');
  for(const t of ['users','notifications','bookings']) await db.query('SELECT id FROM '+t+' LIMIT 0');
  res.json({connected:true,...counts});
 }catch{res.status(503).json({connected:false})}
});
app.use((req,res,next)=>{
 if(!ready||!process.env.SESSION_SECRET)return res.status(503).json({message:'Service starting. Please retry.'});
 if(Object.values(req.body||{}).some(v=>typeof v==='object'&&v!==null)||Object.values(req.query).some(v=>typeof v!=='string'))return res.sendStatus(400);
 next();
});
app.use(['/register','/login','/google-login'],require('express-rate-limit').rateLimit({windowMs:60000,limit:20}));
app.use(require('./routes/auth'));
app.use((req,res,next)=>{
 try{
  const u=jwt.verify((req.headers.authorization||'').replace(/^Bearer /,''),process.env.SESSION_SECRET,{algorithms:['HS256']});
  const fields={user_id:u.id,user_name:u.name,user_role:u.role,admin_role:u.role};
  req.body={...req.body,...fields};
  Object.assign(req.query,fields);
  next();
 }catch{res.status(401).json({message:'Please sign in again'})}
});
app.use(require('./routes/bookings'));
app.use(require('./routes/timetable'));
app.listen(Number(process.env.PORT)||5000,'0.0.0.0');
