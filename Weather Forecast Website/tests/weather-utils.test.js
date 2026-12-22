import test from 'node:test';
import assert from 'node:assert/strict';
import { buildForecastUrl, describeWeather, formatTemperature, normalizeSearchQuery } from '../weather-utils.js';

test('weather codes map to readable conditions and an icon', () => {
  assert.deepEqual(describeWeather(0), ['Clear sky', '☀']);
  assert.deepEqual(describeWeather(95), ['Thunderstorms', '⛈']);
  assert.deepEqual(describeWeather(999), ['Changing skies', '☁']);
});

test('temperatures round to whole degrees', () => {
  assert.equal(formatTemperature(18.6), '19°');
  assert.equal(formatTemperature(-2.4), '-2°');
});

test('city search trims and normalizes spaces', () => {
  assert.equal(normalizeSearchQuery('  New   York  '), 'New York');
  assert.throws(() => normalizeSearchQuery(' '), /at least 2 characters/);
  assert.throws(() => normalizeSearchQuery('x'.repeat(81)), /up to 80 characters/);
});

test('forecast URL requests current, hourly, and seven daily forecasts in selected units', () => {
  const url = buildForecastUrl({ latitude: 40.7, longitude: -74 }, 'fahrenheit');
  assert.equal(url.origin, 'https://api.open-meteo.com');
  assert.equal(url.searchParams.get('latitude'), '40.7');
  assert.equal(url.searchParams.get('temperature_unit'), 'fahrenheit');
  assert.equal(url.searchParams.get('wind_speed_unit'), 'mph');
  assert.equal(url.searchParams.get('forecast_days'), '7');
});
