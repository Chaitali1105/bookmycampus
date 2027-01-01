const { initializeDatabase } = require('./initialize-db.js');
const assert = require('node:assert/strict');
async function run(resources,timetable,legacy,failSeed=false){
    let log=[];let seeded=0;
    const c={query:async(s)=>{
        log.push(s);
        if(s.includes('GET_LOCK'))return [[{acquired:1}]];
        if(s.startsWith('SHOW COLUMNS'))return [legacy?[]:[{Field:'target_role'}]];
        if(s.includes('COUNT(*) AS total FROM resources'))return [[{total:resources}]];
        if(s.includes('COUNT(*) AS total FROM timetable'))return [[{total:timetable}]];
        if(s.startsWith('INSERT INTO')){seeded++; if(failSeed)throw Error('mock seed failure');}
        return [[]];
    },beginTransaction:async()=>log.push('begin'),commit:async()=>log.push('commit'),rollback:async()=>log.push('rollback'),release:()=>log.push('release')};
    if(failSeed)await assert.rejects(initializeDatabase({getConnection:async()=>c}),/mock seed failure/);
    else await initializeDatabase({getConnection:async()=>c});
    assert.equal(log.filter(x=>x.startsWith('CREATE TABLE')).length,5);
    assert.equal(log.filter(x=>/^DROP|^DELETE|^TRUNCATE/.test(x)).length,0);
    assert.equal(log.some(x=>x.startsWith('ALTER TABLE')),legacy);
    assert.equal(log.includes('commit'),!failSeed);
    assert.equal(log.includes('rollback'),failSeed);
    assert.equal(log.at(-1),'release');
    assert.equal(seeded,failSeed?1:resources||timetable?0:7);
}
(async()=>{await run(0,0,false);await run(19,90,false);await run(5,0,true);await run(0,0,false,true); console.log('4 database initialization mock tests passed');})().catch(e=>{console.error(e);process.exitCode=1;});