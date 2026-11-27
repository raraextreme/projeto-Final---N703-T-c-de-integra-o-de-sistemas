const assert = require('node:assert/strict');
const { test } = require('node:test');
const request = require('./request');

test('retorna 404 para uma cidade não encontrada', async () => {
  const response = await request('/api/v1/clima/CidadeInexistente', {
    async findCity(nome) {
      assert.equal(nome, 'CidadeInexistente');
      return null;
    },
  });
  assert.equal(response.status, 404);
  const body = response.body;
  assert.equal(body.codigo, 'CIDADE_NAO_ENCONTRADA');
  assert.equal(body.nome_informado, 'CidadeInexistente');
});
