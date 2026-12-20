const express = require('express');
const app = express();
const {
    Pool
} = require('pg');
const bodyParser = require('body-parser');
const { createMetricRecorder } = require('./metrics');

const pool = new Pool({
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database: process.env.DB_NAME,
    password: process.env.DB_PASS,
    port: parseInt(process.env.DB_PORT || '5432', 10),
});
pool.on('error', (err) => {
    console.error('Idle database connection lost', err.code);
});

app.use(bodyParser.json());

const { recordMetric } = createMetricRecorder();

function hasDatabaseConfig() {
    return Boolean(
        process.env.DB_USER &&
        process.env.DB_HOST &&
        process.env.DB_NAME &&
        process.env.DB_PASS
    );
}

async function initializeDatabase() {
    if (!hasDatabaseConfig()) {
        return;
    }

    await pool.query(`
        SELECT pg_advisory_xact_lock(hashtext('simple-aws-nodejs-app.data'));
        CREATE TABLE IF NOT EXISTS data (
            id SERIAL PRIMARY KEY,
            value TEXT NOT NULL
        )
    `);
}

app.get('/health', (req, res) => {
    res.sendStatus(200);
});

app.get('/data', async(req, res) => {
    const startTime = Date.now();
    recordMetric('RequestCount', 1);

    try {
        const result = await pool.query('SELECT * FROM data');
        recordMetric('SuccessCount', 1);
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        recordMetric('ErrorCount', 1);
        res.sendStatus(500);
    } finally {
        recordMetric('ResponseTime', Date.now() - startTime, 'Milliseconds');
    }
});
app.post('/data', async(req, res) => {
    const startTime = Date.now();
    recordMetric('RequestCount', 1);

    try {
        const {
            value
        } = req.body;
        await pool.query('INSERT INTO data (value) VALUES ($1)', [value]);
        recordMetric('SuccessCount', 1);
        res.sendStatus(201);
    } catch (err) {
        console.error(err);
        recordMetric('ErrorCount', 1);
        res.sendStatus(500);
    } finally {
        recordMetric('ResponseTime', Date.now() - startTime, 'Milliseconds');
    }
});
const port = Number(process.env.PORT || 3000);

initializeDatabase()
    .then(() => {
        const server = app.listen(port, '0.0.0.0', () => {
            console.log(`Server is listening on port ${server.address().port}`);
        });
    })
    .catch((err) => {
        console.error('Failed to initialize database', err);
        process.exit(1);
    });
