const http = require('http');

const SERVER = 'http://localhost:3000';

console.log('\n🔒 Testing Security...\n');

const tests = [
  { url: '/backend/data/participants.csv', shouldFail: true, name: 'Block CSV access' },
  { url: '/backend/uploads/template.png', shouldFail: true, name: 'Block template access' },
  { url: '/', shouldFail: false, name: 'Allow homepage' },
  { url: '/api/health', shouldFail: false, name: 'Allow API health' }
];

async function runTest(test) {
  return new Promise((resolve) => {
    http.get(SERVER + test.url, (res) => {
      const passed = test.shouldFail ? res.statusCode >= 400 : res.statusCode === 200;
      console.log(passed ? '✅' : '❌', test.name, `(${res.statusCode})`);
      resolve();
    }).on('error', () => {
      console.log(test.shouldFail ? '✅' : '❌', test.name, '(Connection error)');
      resolve();
    });
  });
}

async function main() {
  for (const test of tests) await runTest(test);
  console.log('\n');
}

main();