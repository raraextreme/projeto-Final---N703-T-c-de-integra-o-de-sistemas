const assert = require('node:assert/strict');
const { test } = require('node:test');
const request = require('./request');

test('retorna os dados climáticos para uma cidade válida', async () => {
  const response = await request('/api/v1/clima/Fortaleza', {
    async findCity(nome) {
      assert.equal(nome, 'Fortaleza');
      return { nome, estado: 'CE', latitude: -3.7, longitude: -38.5 };
    },
    async weather({ latitude, longitude }) {
      assert.deepEqual([latitude, longitude], [-3.7, -38.5]);
      return { temperatura_min: 24, temperatura_max: 32, condicao: 'Parcialmente nublado',
        unidades: { temperatura: '°C' } };
    },
  });
  assert.equal(response.status, 200);
  const body = response.body;
  assert.equal(body.nome, 'Fortaleza');
  assert.equal(body.estado, 'CE');
  assert.equal(body.clima.temperatura_max, 32);
  assert.equal(body.clima.unidades.temperatura, '°C');
  assert.equal(response.headers['Access-Control-Allow-Origin'], '*');
});
