# System overview
ESP32 station (PM sensor, temperature, humidity) -> HTTPS POST -> PHP REST API -> MySQL -> this dashboard. Today only the dashboard exists and reads demo JSON through `ATK.data`. Readings carry `data_source` ("demonstration" or "sensor") so demo values are never presented as live.
