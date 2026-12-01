// test-server.js
const http = require('http');

const server = http.createServer((req, res) => {
  res.writeHead(200, {'Content-Type': 'text/plain'});
  res.end('Hello from test server!\n');
});

server.listen(5000, '0.0.0.0', () => {
  console.log('Test server running on port 5000 (all interfaces)');
});