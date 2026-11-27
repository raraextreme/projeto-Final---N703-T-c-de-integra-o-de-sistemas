const services = require('./services');
const { version } = require('../package.json');

function createApp(api = services) {
  return async (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');

    function send(status, data) {
      res.writeHead(status);
      res.end(JSON.stringify(data));
    }

    function error(status, codigo, mensagem, extra = {}) {
      send(status, { erro: true, codigo, mensagem, ...extra });
    }

    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      return res.end();
    }

    try {
      const url = new URL(req.url, 'http://localhost');
      const route = url.pathname.match(/^\/api\/v1\/(clima|cidades)(?:\/([^/]+))?\/?$/);

      if (req.method === 'GET' && /^\/api\/v1\/health\/?$/.test(url.pathname)) {
        let status = 'healthy';
        let details = {};
        try {
          await api.check();
        } catch (failure) {
          if (!(failure instanceof services.ExternalServiceError)) throw failure;
          status = 'degraded';
          details = { motivo: 'Serviço externo indisponível', servico: failure.service };
        }
        return send(200, { status, versao: version, timestamp: new Date().toISOString(), ...details });
      }

      if (req.method !== 'GET' || !route) {
        return error(404, 'ROTA_NAO_ENCONTRADA', 'Rota não encontrada');
      }

      const [, resource, encoded = ''] = route;
      const input = decodeURIComponent(encoded).trim();

      if (resource === 'clima') {
        if (input.length < 2 || !/^[\p{L}\p{M} .’'-]+$/u.test(input) || !/\p{L}/u.test(input)) {
          return error(400, 'NOME_INVALIDO', 'Informe um nome de cidade com pelo menos 2 caracteres', {
            nome_informado: input,
          });
        }

        const city = await api.findCity(input);
        if (!city) {
          return error(404, 'CIDADE_NAO_ENCONTRADA', 'Nenhuma cidade encontrada com o nome informado', {
            nome_informado: input,
          });
        }

        const clima = await api.weather(city);
        return send(200, {
          nome: city.nome, estado: city.estado, clima, consultado_em: new Date().toISOString(),
        });
      }

      if (!/^[a-z]{2}$/i.test(input)) {
        return error(400, 'SIGLA_UF_INVALIDA', 'A sigla do estado deve conter exatamente 2 letras', {
          sigla_uf_informada: input,
        });
      }

      const rawLimit = url.searchParams.get('limite') ?? '10';
      const limit = Number(rawLimit);
      if (!/^\d+$/.test(rawLimit) || limit < 1 || limit > 100) {
        return error(400, 'LIMITE_INVALIDO', 'O limite deve ser um inteiro entre 1 e 100');
      }

      const uf = input.toUpperCase();
      const state = (await api.states()).find((item) => item.sigla === uf);
      if (!state) {
        return error(404, 'UF_NAO_ENCONTRADA', 'Estado com a sigla informada não foi encontrado', {
          sigla_uf_informada: input,
        });
      }

      const cidades = (await api.cities(state.id))
        .map(({ nome }) => ({ nome }))
        .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
        .slice(0, limit);
      return send(200, { uf, quantidade_retornada: cidades.length, cidades, consultado_em: new Date().toISOString() });
    } catch (failure) {
      if (failure instanceof URIError) return error(400, 'URL_INVALIDA', 'URL com codificação inválida');
      if (failure instanceof services.ExternalServiceError) {
        return error(503, 'SERVICO_EXTERNO_INDISPONIVEL', failure.message, { servico: failure.service });
      }
      console.error(failure);
      return error(500, 'ERRO_INTERNO', 'Não foi possível processar a requisição');
    }
  };
}

module.exports = { createApp };
