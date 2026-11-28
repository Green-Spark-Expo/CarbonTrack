# Planned REST API (base URL set in Settings)
- GET /health
- GET /stations -> sensors array
- GET /readings?sensor_id=ATK001&hours=24 -> readings array
- POST /readings (sent by the device or gateway, authenticated server-side)
- GET /alerts
- POST /community-reports {category, description, latitude, longitude, timestamp}
Reading payload: {"sensor_id":"ATK001","pm25":18.4,"pm10":32.6,"temperature":24.5,"humidity":68,"timestamp":"2026-11-26T10:30:00+03:00"}
