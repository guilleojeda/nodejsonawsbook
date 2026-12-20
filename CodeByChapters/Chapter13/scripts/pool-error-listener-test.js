const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const path = require('node:path');

const appPath = path.resolve(
    process.env.POOL_APP_PATH || path.join(__dirname, '..', 'app.js'),
);

const childScript = `
const EventEmitter = require('node:events');
const Module = require('node:module');
let pool;

class FakePool extends EventEmitter {
    constructor() {
        super();
        pool = this;
    }
}

const originalLoad = Module._load;
Module._load = function(request, parent, isMain) {
    if (request === 'pg') {
        return { Pool: FakePool };
    }
    return originalLoad.call(this, request, parent, isMain);
};

require(${JSON.stringify(appPath)});

setTimeout(() => {
    if (!pool) {
        throw new Error('The app did not create a PostgreSQL pool');
    }
    if (pool.listenerCount('error') !== 1) {
        throw new Error(
            'Expected one pool error listener, got ' + pool.listenerCount('error'),
        );
    }
    pool.emit('error', { code: 'TEST_IDLE' });
    setTimeout(() => process.exit(0), 25);
}, 100);
`;

const result = spawnSync(process.execPath, ['-e', childScript], {
    env: {
        ...process.env,
        DB_USER: '',
        DB_HOST: '',
        DB_NAME: '',
        DB_PASS: '',
        PORT: '0',
    },
    encoding: 'utf8',
});

assert.equal(
    result.status,
    0,
    `${appPath} did not keep the process alive after an idle pool error.\n${result.stderr}`,
);
assert.match(
    result.stderr,
    /Idle database connection lost TEST_IDLE/,
    `${appPath} did not log the idle pool error code`,
);

console.log(`Pool error listener behavior passed for ${appPath}.`);
