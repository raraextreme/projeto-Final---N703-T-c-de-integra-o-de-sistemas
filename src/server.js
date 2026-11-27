const { createServer } = require('node:http');
const { createApp } = require('./app');

createServer(createApp()).listen(3000, () => {
  console.log('API disponível em http://localhost:3000');
});
