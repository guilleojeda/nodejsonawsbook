const express = require('express');
const app = express();
const {
    Pool
} = require('pg');
const bodyParser = require('body-parser');

const pool = new Pool({
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database: process.env.DB_NAME,
    password: process.env.DB_PASS,
    port: parseInt(process.env.DB_PORT || '5432'),
});
pool.on('error', (err) => {
    console.error('Idle database connection lost', err.code);
});
app.use(bodyParser.json());

app.get('/data', async(req, res) => {
    try {
        const result = await pool.query('SELECT * FROM data');
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.sendStatus(500);
    }
});
app.post('/data', async(req, res) => {
    try {
        const {
            value
        } = req.body;
        await pool.query('INSERT INTO data (value) VALUES ($1)', [value]);
        res.sendStatus(201);
    } catch (err) {
        console.error(err);
        res.sendStatus(500);
    }
});
app.get('/health', (req, res) => {
    res.sendStatus(200);
});

const port = process.env.PORT || 3000;
app.listen(port, '0.0.0.0', () => {
    console.log(`Server is listening on port ${port}`);
});
