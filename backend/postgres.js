const {Pool, types} = require('pg');
const fs = require('node:fs');
types.setTypeParser(1082, value => value);
types.setTypeParser(20, Number);
const url = new URL(process.env.DATABASE_URL);
url.searchParams.delete('sslmode');
const pool = new Pool({connectionString:url.href, max:4, ssl:{rejectUnauthorized:true},connectionTimeoutMillis:15000});
pool.on('error',e=>console.error('Database connection interrupted', e.code));

// Adapt the existing parameterized queries and result shapes for PostgreSQL.
function adapter(client) {
  return {
    async query(statement, params=[]) {
      let i=0;
      let sql=statement.trim()
        .replaceAll('?',()=>'$'+(++i))
        .replace(/DATE_FORMAT\(([\w.]+), '%Y-%m-%d'\)/g,"to_char($1,'YYYY-MM-DD')")
        .replace(/DAYNAME\((\$\d+)\)/g,"to_char($1::date,'FMDay')")
        .replace(/FIELD\(t.day,([^)]+)\)/g,(_,days)=>"array_position(ARRAY["+days.replaceAll('"',"'")+"],t.day)")
        .replace(/WHERE email = (\$\d+)/gi,'WHERE lower(email) = lower($1)');
      if(/^INSERT INTO (users|resources|bookings)\b/i.test(sql)) sql+=' RETURNING id';
      const result=await client.query(sql,params);
      return [/^SELECT/i.test(sql) ? result.rows :
        {insertId:result.rows[0]?.id,affectedRows:result.rowCount}];
    },
    beginTransaction:()=>client.query('BEGIN'),
    commit:()=>client.query('COMMIT'),
    rollback:()=>client.query('ROLLBACK'),
    release:()=>client.release()
  };
}
module.exports={
  query:adapter(pool).query,
  getConnection:async()=>adapter(await pool.connect()),
  async initialize(seed){
    const client=await pool.connect();
    try{
      await client.query('BEGIN');
      await client.query('SELECT pg_advisory_xact_lock(783412)');
      await client.query(fs.readFileSync(__dirname+'/postgres.sql','utf8'));
      const data=await client.query('SELECT 1 FROM resources UNION ALL SELECT 1 FROM timetable LIMIT 1');
      if(!data.rows.length) for(const statement of seed) await client.query(statement);
      await client.query('COMMIT');
    }catch(e){await client.query('ROLLBACK');throw e}
    finally{client.release()}
  }
};
