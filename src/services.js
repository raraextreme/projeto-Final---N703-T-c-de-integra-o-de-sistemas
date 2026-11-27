const ibge = 'https://servicodados.ibge.gov.br/api/v1/localidades';
const geocoding = 'https://geocoding-api.open-meteo.com/v1/search';
const forecast = 'https://api.open-meteo.com/v1/forecast';

const normalize = (name) => name.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

class ExternalServiceError extends Error {
  constructor(service, cause) {
    super('Não foi possível obter dados do serviço externo. Tente novamente em alguns instantes', { cause });
    this.service = service;
  }
}

async function request(service, endpoint, params = {}, parse = (data) => data) {
  try {
    const url = new URL(endpoint);
    url.search = new URLSearchParams(params);
    const response = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return parse(await response.json());
  } catch (cause) {
    throw new ExternalServiceError(service, cause);
  }
}

function list(endpoint) {
  return request('IBGE', endpoint, {}, (data) => {
    if (!Array.isArray(data)) throw new Error('Lista inválida');
    return data;
  });
}

const states = () => list(`${ibge}/estados`);
const cities = (stateId) => list(`${ibge}/estados/${stateId}/municipios`);

async function findCity(name) {
  const query = normalize(name);
  const [municipalities, federativeUnits] = await Promise.all([
    list(`${ibge}/municipios`), states(),
  ]);
  const ordered = municipalities.sort((a, b) =>
    a.nome.localeCompare(b.nome, 'pt-BR') || a.id - b.id);
  const city = ordered.find((item) => normalize(item.nome) === query)
    ?? ordered.find((item) => normalize(item.nome).startsWith(query));
  if (!city) return null;

  const state = federativeUnits.find((item) => String(city.id).startsWith(String(item.id)));
  if (!state) throw new ExternalServiceError('IBGE');

  return request('Open-Meteo Geocoding', geocoding, {
    name: `${city.nome}, ${state.nome}`,
    countryCode: 'BR',
    count: 100,
    language: 'pt',
  }, (data) => {
    const location = data.results?.find((item) =>
      item.country_code === 'BR'
      && normalize(item.name) === normalize(city.nome)
      && Number.isFinite(item.latitude) && Number.isFinite(item.longitude));
    if (!location) throw new Error('Coordenadas não encontradas');
    return { nome: city.nome, estado: state.sigla, latitude: location.latitude, longitude: location.longitude };
  });
}

const weatherLabels = {
  0: 'Céu limpo', 1: 'Predominantemente limpo', 2: 'Parcialmente nublado', 3: 'Encoberto',
  45: 'Neblina', 48: 'Neblina com geada', 51: 'Garoa leve', 53: 'Garoa moderada',
  55: 'Garoa intensa', 56: 'Garoa congelante leve', 57: 'Garoa congelante intensa',
  61: 'Chuva leve', 63: 'Chuva moderada', 65: 'Chuva intensa',
  66: 'Chuva congelante leve', 67: 'Chuva congelante intensa',
  71: 'Neve leve', 73: 'Neve moderada', 75: 'Neve intensa', 77: 'Grãos de neve',
  80: 'Pancadas leves', 81: 'Pancadas moderadas', 82: 'Pancadas fortes',
  85: 'Pancadas leves de neve', 86: 'Pancadas fortes de neve',
  95: 'Trovoadas', 96: 'Trovoadas com granizo leve', 99: 'Trovoadas com granizo forte',
};

function weather({ latitude, longitude }) {
  return request('Open-Meteo Forecast', forecast, {
    latitude, longitude, timezone: 'auto', forecast_days: 1,
    daily: 'temperature_2m_min,temperature_2m_max,weather_code',
  }, ({ daily, daily_units }) => {
    const min = daily?.temperature_2m_min?.[0];
    const max = daily?.temperature_2m_max?.[0];
    const code = daily?.weather_code?.[0];
    const unit = daily_units?.temperature_2m_min;
    if (![min, max, code].every(Number.isFinite) || !unit) throw new Error('Previsão incompleta');
    return {
      temperatura_min: min,
      temperatura_max: max,
      condicao: weatherLabels[code] ?? `Código meteorológico ${code}`,
      unidades: { temperatura: unit },
    };
  });
}

async function check() {
  const [city] = await Promise.all([findCity('Fortaleza'), cities(23)]);
  if (!city) throw new ExternalServiceError('IBGE');
  await weather(city);
}

module.exports = { states, cities, findCity, weather, check, ExternalServiceError };
