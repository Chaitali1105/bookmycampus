const express = require('express');
const cors = require('cors');
const db = require('./db');
const { initializeDatabase } = require('./initialize-db');
const authRoutes = require('./routes/auth');
const bookingsRoutes = require('./routes/bookings');
const timetableRoutes = require('./routes/timetable');

const app = express();
const PORT = Number(process.env.PORT) || 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logging
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
    next();
});

// Routes
app.use('/', authRoutes);
app.use('/', bookingsRoutes);
app.use('/', timetableRoutes);

// Health check endpoint
app.get('/health', async (req, res) => {
    try {
        await db.query('SELECT 1');
        res.json({ status: 'ok', database: 'connected' });
    } catch {
        res.status(503).json({ status: 'unavailable', database: 'unavailable' });
    }
});

// A Railway health check must not pass before the schema is ready.
async function start() {
    for (let attempt = 1; attempt <= 12; attempt++) {
        try {
            await initializeDatabase(db);
            console.log('Database schema ready');
            app.listen(PORT, '0.0.0.0', () => {
                console.log(`BookMyCampus server running on port ${PORT}`);
            });
            return;
        } catch (error) {
            console.error('Database initialization failed:', error.code || error.name);
            if (attempt === 12) throw error;
            await new Promise(resolve => setTimeout(resolve, 5000));
        }
    }
}

start().catch(() => process.exit(1));
