# Atmos Weather

Atmos is a responsive weather forecast app built with HTML, CSS, and vanilla JavaScript. It shows current conditions and a seven-day outlook for a searched city or your detected location.

## Features

- Current temperature, feels-like temperature, conditions, humidity, wind, UV index, rain chance, and sunset.
- Seven-day high and low temperatures, weather icons, and daily rain chances.
- City search with input validation and useful error messages.
- Browser geolocation on startup and on demand. If startup location access is unavailable, the app shows London as a sample forecast.
- Celsius and Fahrenheit display, responsive layout, keyboard focus styles, and accessible labels.
- Forecast data and place names from the free Open-Meteo APIs. No API key is needed.

## Requirements

- Node.js 20.19 or newer (Node.js LTS is recommended).
- npm.

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite. Location detection requires permission and a secure browser context; `localhost` is supported. City search works without location permission.

## Checks

```bash
npm test
npm run build
npm run preview
```

The Node.js test suite checks weather-code descriptions, temperature formatting, city input validation, and forecast request parameters. The production build command checks that Vite can bundle the app.

## Project structure

```text
index.html                 Page content and accessible controls
styles.css                 Responsive visual design
app.js                     Geolocation, search, API calls, and rendering
weather-utils.js           Reusable forecast and input helpers
tests/weather-utils.test.js Built-in Node.js unit tests
```

## Data sources

- [Open-Meteo forecast API](https://open-meteo.com/en/docs)
- [Open-Meteo geocoding API](https://open-meteo.com/en/docs/geocoding-api)

This is a static front-end app, so Express is not needed: Vite serves the development app and Open-Meteo provides the weather and geocoding endpoints directly.

## Project checklist

- [x] Create the HTML, CSS, and JavaScript app structure.
- [x] Implement current and upcoming weather from a live API.
- [x] Add city search and browser location detection.
- [x] Handle empty/oversized input and API or location errors.
- [x] Add responsive layout and accessible controls.
- [x] Add setup instructions and automated unit checks.
- [ ] Publish the source and screenshots to a public GitHub repository.
