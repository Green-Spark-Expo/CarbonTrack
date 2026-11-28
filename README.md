# AirTrack Kenya
Local air. Local data. Local action. Parent project: Carbon Track. Built by Green Guard.

An IoT and GIS air quality monitoring and community alert dashboard. This is a **frontend prototype** that runs without a backend on clearly labelled demonstration data.

## Features
Overview KPIs and trend chart, Leaflet live map with layers and search, air quality trends (24 h, 7 d, 30 d), station table with details, threshold alerts with review state, reports with CSV and print, community reporting (stored locally, always unverified), settings, light and dark mode, mobile drawer.

## Stack
HTML5, CSS3, vanilla JavaScript, Inter font, Chart.js 4.4.1 and Leaflet 1.9.4 (cdnjs), OpenStreetMap tiles. Charts, map and fonts need an internet connection.

## Run
Open `index.html` in a browser, or serve the folder: `python3 -m http.server 8000` then visit http://localhost:8000. Opening from disk works through a bundled data fallback.

## Structure
`pages/` one HTML file per module; `js/navigation.js` shared shell; `js/services/` data, API, sensor and storage layers; `data/` demo JSON (and `demo-data.js`, the file:// copy); `docs/` technical docs; `backend/` and `hardware/` planned work.

## Demonstration data
Edit `data/*.json`, then regenerate `data/demo-data.js` from the same content (`window.ATK_DEMO = {sensors, readings, alerts, facilities, "community-reports"}`). Locations are illustrative, not real deployment sites.

## Add a station
Add an object to `data/sensors.json` (sensor_id, sensor_name, latitude, longitude, location, status, last_seen) and readings with the same sensor_id to `readings.json`.

## Connect later
Set the API base URL in Settings. `js/services/api-service.js` already defines the calls; see `docs/api-documentation.md` and `docs/sensor-integration.md`. ESP32 devices post to the backend, never to the browser, and API keys stay server-side.

## Deploy
Upload the folder to any static host (GitHub Pages, Netlify, shared hosting).
