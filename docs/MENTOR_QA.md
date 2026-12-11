# Mentor Q&A (Honest Talking Points)

1. **Why is this useful for a college like KIET?**
   Colleges pay for water pumping, storage, and tankers every month, and night-time tank overflows or toilet/pipe leaks often go unnoticed for weeks. AquaBaseline learns each building's normal hourly pattern and flags unusual use early so maintenance staff know which building to check first.

2. **Is it running on real KIET meters right now?**
   No. It has not yet been connected to physical meters at KIET or tested by a live facilities team. It currently runs on a 6-building stand-in dataset following the Tethys campus water schema (`is_standin: true`), ready to swap in real CSVs via `scripts/prepare_tethys.py`.

3. **How do you know it catches leaks better than simple rules?**
   On the stand-in campus benchmark (`data/processed/validation_real.json`), our hour-aware model caught `66.7%` of `+250 L/h` leaks, `83.3%` of `+500 L/h` leaks, `86.7%` of `+1000 L/h` leaks, and `93.3%` of `+2000 L/h` leaks. A daily-total IQR rule caught `0.0%` at all four sizes, and a flat threshold caught `0.0%` up to `+1000 L/h` (`66.7%` at `+2000 L/h`).

4. **Does an alert mean a confirmed leak?**
   No. An alert means water use was unusually high for that hour of the week. It could be a real leak, a planned event, or a meter fault. Staff verify on site and log the outcome.

5. **How much does it cost to pilot?**
   Indicative web prices (checked Nov 2026, not vendor quotes) are roughly Rs 1.2 to 2.7 lakh for a 3-building pilot using budget LoRaWAN/pulse meters, or Rs 3.5 to 4.2 lakh with premium ultrasonic meters. Details are in the one-page Meter Guide PDF (`/docs/AquaBaseline_Meter_Brief.pdf`).
