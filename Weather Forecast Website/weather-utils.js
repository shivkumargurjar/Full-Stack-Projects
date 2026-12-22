export const weatherDescriptions = {
  0: ['Clear sky', '☀'], 1: ['Mostly clear', '🌤'], 2: ['Partly cloudy', '⛅'], 3: ['Overcast', '☁'],
  45: ['Foggy', '🌫'], 48: ['Icy fog', '🌫'], 51: ['Light drizzle', '🌦'], 53: ['Drizzle', '🌦'], 55: ['Heavy drizzle', '🌧'],
  56: ['Freezing drizzle', '🌧'], 57: ['Freezing drizzle', '🌧'], 61: ['Light rain', '🌦'], 63: ['Rain showers', '🌧'], 65: ['Heavy rain', '🌧'],
  66: ['Freezing rain', '🌧'], 67: ['Freezing rain', '🌧'], 71: ['Light snow', '🌨'], 73: ['Snow', '🌨'], 75: ['Heavy snow', '❄'],
  77: ['Snow grains', '❄'], 80: ['Passing showers', '🌦'], 81: ['Rain showers', '🌧'], 82: ['Heavy showers', '🌧'], 85: ['Snow showers', '🌨'],
  86: ['Heavy snow showers', '🌨'], 95: ['Thunderstorms', '⛈'], 96: ['Storms & hail', '⛈'], 99: ['Storms & hail', '⛈'],
};

export function describeWeather(code) {
  return weatherDescriptions[code] || ['Changing skies', '☁'];
}

export function formatTemperature(value) {
  return `${Math.round(value ?? 0)}°`;
}

export function normalizeSearchQuery(query) {
  const value = String(query ?? '').trim().replace(/\s+/g, ' ');
  if (value.length < 2) throw new Error('Enter at least 2 characters to search for a city.');
  if (value.length > 80) throw new Error('City names can be up to 80 characters long.');
  return value;
}

export function buildForecastUrl(place, unit = 'celsius') {
  const url = new URL('https://api.open-meteo.com/v1/forecast');
  url.search = new URLSearchParams({
    latitude: place.latitude, longitude: place.longitude,
    current: 'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m',
    hourly: 'precipitation_probability',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_probability_max',
    temperature_unit: unit, wind_speed_unit: unit === 'fahrenheit' ? 'mph' : 'kmh', timezone: 'auto', forecast_days: '7',
  });
  return url;
}
