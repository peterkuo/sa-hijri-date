# Saudi Hijri & Gregorian

**Saudi Hijri & Gregorian** (`sa-hijri-date`, `v001 · Beta`) is a 100% local, offline-ready web tool for Saudi Arabia (`data-region="SA"`):

- **Umm al-Qura Hijri ↔ Gregorian Converter**: Bidirectional conversion powered by an embedded, lossless KACST/ICU Umm al-Qura month-length table covering **1318–1500 AH** (`1900-04-30` to `2077-11-16` CE), with deterministic arithmetic fallback outside that range.
- **Hijri (354.37d) vs. Gregorian (365.25d) Contract, Salary & EOSB Comparator**:
  - Compares exact UTC day counts (`Date.UTC`, immune to DST) across Hijri and Gregorian year bases (`354.37d` vs `365.25d`, with optional `354` / `355` / `365` overrides).
  - Computes Saudi Labor Law (MHRSD Royal Decree M/51, Art. 84 & Art. 85) End-of-Service Benefit (EOSB) payouts and highlights Art. 85 resignation tier cliffs when Hijri service crosses a threshold earlier than Gregorian.
  - Uses integer **Halalas** (`1 SAR = 100 Halalas`) for exact, zero-drift currency calculations.
- **Bilingual Arabic (RTL) & English**: Full Arabic (`ar`, `dir="rtl"`) and English (`en`, `dir="ltr"`) interface, with printable A4 comparison statements and single-file offline HTML export.
- **Zero-Upload Privacy**: All dates, wages, and calculations stay strictly in your browser (`localStorage`). Zero external CDNs or network requests during use.

## Disclaimer

For estimation and reference only; not formal legal, Sharia, or tax advice. Based on the KACST Umm al-Qura calendar and Saudi Labor Law (MHRSD Royal Decree M/51, 2025–2026).

## License

[MIT License](./LICENSE) · `by TaiOne`
