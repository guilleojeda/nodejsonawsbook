const assert = require('node:assert/strict');
const express = require('express');
const pg = require('pg');

// Run in a separate process with no database, network listener or AWS calls.
delete process.env.DB_HOST;
express.application.listen = () => {};

let pool;
pg.Pool = class extends pg.Pool {
    constructor(options) {
        super(options);
        pool = this;
    }
};

require('../app');

assert.equal(pool.listenerCount('error'), 1);
const messages = [];
const logError = console.error;
try {
    console.error = (...args) => messages.push(args);
    pool.emit('error', Object.assign(new Error('Idle connection closed'), {
        code: '57P01',
    }));
} finally {
    console.error = logError;
}
assert.deepEqual(messages, [['Idle database connection lost', '57P01']]);
console.log('The app handled the idle connection error and kept running.');
