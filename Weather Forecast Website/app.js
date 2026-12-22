import { buildForecastUrl, describeWeather, formatTemperature, normalizeSearchQuery } from './weather-utils.js';

const $ = (selector) => document.querySelector(selector);
const state = { unit: 'celsius', place: null, forecast: null, loading: false };
const describe = describeWeather;
const rounded = (value) => Math.round(value ?? 0);
const temperature = formatTemperature;
const dayName = (date, index) => index === 0 ? 'Today' : new Intl.DateTimeFormat(undefined, { weekday: 'short', timeZone: state.forecast.timezone }).format(new Date(`${date}T12:00:00`));
const prettyDate = (date) => new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric', timeZone: state.forecast.timezone }).format(new Date(date));

function setStatus(message = '') { $('#status-line').textContent = message; }
function showError(message) { setStatus(message); }

async function getJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error('The weather service is having a moment. Please try again.');
  return response.json();
}

function placeLabel(place) {
  const region = place.admin1 && place.admin1 !== place.name ? place.admin1 : '';
  const country = place.country || '';
  return [place.name, region, country].filter(Boolean).join(', ');
}

async function findCity(query) {
  const url = new URL('https://geocoding-api.open-meteo.com/v1/search');
  url.search = new URLSearchParams({ name: query, count: '1', language: 'en', format: 'json' });
  const data = await getJson(url);
  if (!data.results?.length) throw new Error(`We couldn't find “${query}”. Try another city name.`);
  return data.results[0];
}

async function reversePlace(latitude, longitude) {
  const url = new URL('https://geocoding-api.open-meteo.com/v1/reverse');
  url.search = new URLSearchParams({ latitude, longitude, language: 'en', format: 'json' });
  const data = await getJson(url);
  if (data.results?.length) return data.results[0];
  return { name: 'Your location', latitude, longitude };
}

async function loadForecast(place) {
  state.place = place;
  state.loading = true;
  setStatus(`A little look at ${place.name}…`);
  $('#city-name').textContent = placeLabel(place);
  $('#forecast-list').innerHTML = '<div class="forecast-loading">Laying out the week<span>· · ·</span></div>';
  try {
    const forecast = await getJson(buildForecastUrl(place, state.unit));
    state.forecast = forecast;
    render(forecast);
    setStatus('');
  } catch (error) {
    showError(error.message || 'Could not load the forecast. Please try again.');
  } finally { state.loading = false; }
}

function render(data) {
  const current = data.current;
  const daily = data.daily;
  const [description, icon] = describe(current.weather_code);
  $('#city-name').textContent = placeLabel(state.place);
  $('#local-date').textContent = prettyDate(current.time.slice(0, 10));
  $('#temperature').textContent = temperature(current.temperature_2m);
  $('#current-icon').textContent = icon;
  $('#condition').textContent = description;
  $('#feels-like').textContent = `FEELS LIKE ${temperature(current.apparent_temperature)}`;
  $('#weather-note').textContent = current.is_day ? (current.temperature_2m >= 29 ? 'Keep cool and take it easy.' : 'A lovely day to get out there.') : 'A little something to wind down to.';
  $('#low-high').textContent = `H ${temperature(daily.temperature_2m_max[0])}  ·  L ${temperature(daily.temperature_2m_min[0])}`;
  const low = daily.temperature_2m_min[0], high = daily.temperature_2m_max[0];
  $('#range-fill').style.width = `${Math.min(100, Math.max(18, 28 + ((current.temperature_2m - low) / Math.max(1, high - low)) * 62))}%`;
  $('#humidity').textContent = `${current.relative_humidity_2m}%`;
  $('#wind').textContent = `${rounded(current.wind_speed_10m)} ${state.unit === 'fahrenheit' ? 'mph' : 'km/h'}`;
  const uv = daily.uv_index_max[0];
  const uvLabel = uv < 3 ? 'Low' : uv < 6 ? 'Moderate' : uv < 8 ? 'High' : uv < 11 ? 'Very high' : 'Extreme';
  $('#uv').innerHTML = `${rounded(uv)} <small>${uvLabel}</small>`;
  const hourIndex = Math.max(0, data.hourly.time.findIndex((time) => time >= current.time));
  const rain = data.hourly.precipitation_probability[hourIndex] ?? daily.precipitation_probability_max[0];
  $('#rain').textContent = `${rounded(rain)}%`;
  const sunset = new Date(daily.sunset[0]);
  $('#sunset').textContent = `around ${new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit', timeZone: data.timezone }).format(sunset)}`;
  $('#forecast-list').innerHTML = daily.time.map((date, index) => {
    const [dayDescription, dayIcon] = describe(daily.weather_code[index]);
    return `<article class="forecast-day" aria-label="${dayName(date, index)}: ${dayDescription}, high ${temperature(daily.temperature_2m_max[index])}, low ${temperature(daily.temperature_2m_min[index])}"><span class="day-name">${dayName(date, index)}</span><span class="day-icon" aria-hidden="true">${dayIcon}</span><span class="day-note">${rounded(daily.precipitation_probability_max[index])}% rain</span><span class="day-temps"><span>${temperature(daily.temperature_2m_max[index])}</span><span>${temperature(daily.temperature_2m_min[index])}</span></span></article>`;
  }).join('');
}

async function detectLocation(automatic = false) {
  if (!navigator.geolocation) {
    if (!automatic) showError('Location detection is not available in this browser. Search for a city instead.');
    return;
  }
  const button = $('#locate-button');
  button.disabled = true;
  setStatus('Finding your patch of sky…');
  navigator.geolocation.getCurrentPosition(async ({ coords }) => {
    try { await loadForecast(await reversePlace(coords.latitude, coords.longitude)); }
    catch (error) { showError(error.message || 'Could not identify your location. Try searching for a city.'); }
    finally { button.disabled = false; }
  }, async (error) => {
    button.disabled = false;
    const messages = { 1: 'Location access was declined. Search for a city to see its forecast.', 2: 'Your location could not be found. Please try searching for a city.', 3: 'Location lookup took too long. Try again or search for a city.' };
    if (!automatic) showError(messages[error.code] || messages[2]);
    else {
      setStatus('Location is unavailable, so here’s the weather in London.');
      try { await loadForecast(await findCity('London')); setStatus('Location is unavailable, so here’s the weather in London.'); }
      catch { showError('Could not reach the weather service. Please check your connection and try again.'); }
    }
  }, { enableHighAccuracy: false, timeout: 9000, maximumAge: 600000 });
}

$('#search-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  if (state.loading) return;
  let query;
  try { query = normalizeSearchQuery($('#location-input').value); }
  catch (error) { showError(error.message); $('#location-input').focus(); return; }
  setStatus('Finding that place…');
  try { await loadForecast(await findCity(query)); }
  catch (error) { showError(error.message || 'Could not find that place. Try another city.'); }
});

$('#locate-button').addEventListener('click', () => detectLocation(false));
$('#unit-toggle').addEventListener('click', async () => {
  if (state.loading) return;
  state.unit = state.unit === 'celsius' ? 'fahrenheit' : 'celsius';
  $('#unit-toggle').textContent = state.unit === 'celsius' ? '°C' : '°F';
  if (state.place) await loadForecast(state.place);
});
$('#today-label').textContent = new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date()).toUpperCase();
detectLocation(true);
