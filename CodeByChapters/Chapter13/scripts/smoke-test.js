const http = require('node:http');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { setTimeout: delay } = require('node:timers/promises');

const appDir = path.resolve(__dirname, '..');
const preloadArg = process.argv.find((arg) => arg.startsWith('--preload='));
const nodeArgs = [];

if (preloadArg) {
  nodeArgs.push('-r', preloadArg.slice('--preload='.length));
}

nodeArgs.push('app.js');

// This is a health check, not a database integration test. Keep the child
// environment local so exported database settings cannot turn it into one.
function smokeEnvironment() {
  const env = {
    PORT: '0',
    OTEL_SERVICE_NAME: 'SimpleAWSNodejsApp',
    OTEL_EXPORTER_OTLP_TRACES_ENDPOINT: 'http://127.0.0.1:4317',
  };
  if (process.env.PATH) {
    env.PATH = process.env.PATH;
  }
  return env;
}

function requestHealth(targetPort) {
  return new Promise((resolve, reject) => {
    const req = http.get(`http://127.0.0.1:${targetPort}/health`, (res) => {
      let body = '';
      res.setEncoding('utf8');
      res.on('data', (chunk) => {
        body += chunk;
      });
      res.on('end', () => {
        resolve({ statusCode: res.statusCode, body });
      });
    });

    req.on('error', reject);
    req.setTimeout(1000, () => {
      req.destroy(new Error('Timed out waiting for /health'));
    });
  });
}

async function main() {
  const child = spawn(process.execPath, nodeArgs, {
    cwd: appDir,
    env: smokeEnvironment(),
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  let output = '';
  child.stdout.on('data', (chunk) => {
    output += chunk.toString();
  });
  child.stderr.on('data', (chunk) => {
    output += chunk.toString();
  });

  try {
    for (let attempt = 0; attempt < 30; attempt += 1) {
      if (child.exitCode !== null) {
        throw new Error(`App exited early with code ${child.exitCode}.\n${output}`);
      }

      try {
        const reportedPort = output.match(/Server is listening on port (\d+)/);
        const targetPort = Number(reportedPort && reportedPort[1]);
        if (!targetPort) {
          await delay(250);
          continue;
        }

        const response = await requestHealth(targetPort);
        if (child.exitCode !== null) {
          throw new Error(`App exited before the health response with code ${child.exitCode}.\n${output}`);
        }
        if (response.statusCode === 200 && response.body.trim() === 'OK') {
          console.log('Smoke test passed: /health returned HTTP 200 OK.');
          return;
        }
      } catch (_) {
        // The server may still be starting; retry below.
      }

      await delay(250);
    }

    throw new Error(`Timed out waiting for /health to return HTTP 200 OK.\n${output}`);
  } finally {
    child.kill('SIGTERM');
    await delay(250);
    if (child.exitCode === null) {
      child.kill('SIGKILL');
    }
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});

