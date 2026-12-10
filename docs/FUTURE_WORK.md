# Future Work: Path from Prototype to Campus Pilot

The following capabilities are intentionally out of scope for this simulated-data capstone prototype and represent the roadmap for a real campus deployment:

1. **Real Authentication & Role-Based Access:** Replace the demo persona picker with secure login (OAuth / campus SSO / phone OTP) and enforced worker vs. supervisor permissions.
2. **Background Push Notifications:** Implement Web Push with VAPID keys and a push subscription store so workers receive alerts even when the PWA is closed.
3. **WhatsApp Business & India DLT SMS Integration:** Connect the notification preview channels to an approved WhatsApp Business API provider and DLT-registered SMS gateway.
4. **Physical Meter Ingestion (`POST /api/ingest`):** Connect clamp-on ultrasonic or BIS-certified pulse meters (e.g., via ESP32 + LoRaWAN 865-867 MHz) to stream real 15-minute cumulative readings.
5. **Native App Packaging & Field Trials:** Conduct a 2-week usability pilot with real KIET maintenance staff, refine Hindi terminology, and optionally wrap the PWA with Capacitor/TWA if store distribution is needed.
6. **Data Privacy & Compliance:** Establish worker consent, photo retention policies, and compliance with India's Digital Personal Data Protection Act before storing real staff data or site photos.
