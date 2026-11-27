const { createApp } = require('../src/app');

module.exports = async function request(url, services) {
  const headers = {};
  const response = {
    setHeader(name, value) { headers[name] = value; },
    writeHead(status) { this.status = status; },
    end(body) { this.body = JSON.parse(body); },
  };
  await createApp(services)({ method: 'GET', url }, response);
  return { status: response.status, body: response.body, headers };
};
