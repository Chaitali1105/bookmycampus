const db = require('./db');
const sql = require('fs').readFileSync(__dirname+'/schema.sql','utf8')
  .replace(/^--.*$/gm,'').split(/;\s*(?:\n|$)/).map(x=>x.trim()).filter(Boolean);
module.exports = async function initialize(){
 const c=await db.getConnection();
 try {
  const [[lock]]=await c.query("SELECT GET_LOCK('bmc_init',15) AS ok");
  if(!lock.ok) throw Error('busy');
  for(const stmt of sql.filter(x=>x.startsWith('CREATE TABLE IF NOT EXISTS'))) await c.query(stmt);
  await c.beginTransaction();
  const [[row]]=await c.query('SELECT (SELECT COUNT(*) FROM resources)+(SELECT COUNT(*) FROM timetable) AS n');
  if(!Number(row.n)) for(const stmt of sql.filter(x=>/^INSERT INTO (resources|timetable) /.test(x))) await c.query(stmt);
  await c.commit();
 } catch(e){await c.rollback();throw e}
 finally{await c.query("SELECT RELEASE_LOCK('bmc_init')");c.release()}
}
