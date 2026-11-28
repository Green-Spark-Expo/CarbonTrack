# ESP32 integration
Send the reading payload every few minutes over HTTPS to POST /readings with a per-device token stored in firmware and validated by the server. Validation rules are in `js/services/sensor-service.js`. Calibrate low-cost PM sensors against a reference before trusting values.
