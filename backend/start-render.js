// Keep account and booking routes unavailable until the database is configured.
if (process.env.DATABASE_URL || process.env.DB_HOST) {
  require('./server');
} else {
  const app = require('express')();
  app.get('/health', (req,res)=>res.json({status:'awaiting_database',ready:false}));
  app.use((req,res)=>res.status(503).json({message:'Database configuration pending'}));
  app.listen(Number(process.env.PORT)||10000,'0.0.0.0');
}
