# Solarex — Rooftop Solar Planning Calculator

[![Calculation tests](https://github.com/slayer5471/SOLAREX/actions/workflows/tests.yml/badge.svg?branch=main)](https://github.com/slayer5471/SOLAREX/actions/workflows/tests.yml)

Solarex is a browser-based educational prototype for exploring rooftop solar feasibility. It combines a roof-area drawing tool, a demand-based panel estimate, financial projections, weather-adjusted generation estimates, and map-based supplier discovery.

> **Important:** Solarex is a planning and learning tool, not an engineering design, vendor quotation, subsidy approval, or guaranteed savings calculator. Verify all inputs and estimates with your local electricity distribution company (DISCOM), the relevant government portal, and a qualified solar installer before making a purchase.

## What is implemented

- **Roof measurement:** Search for an address and draw or edit a roof outline on a Leaflet map. The measured area is passed into the calculator.
- **Solar sizing:** Estimate electricity consumption from the entered monthly bill and the selected city's preset tariff. The current implementation estimates the number of 540 W panels needed and constrains the result by available roof area.
- **Financial estimate:** Display indicative system cost, a hard-coded subsidy estimate, monthly bill coverage, savings, payback and ten-year value.
- **Generation estimate:** Estimate annual and monthly generation from city-level solar-hour assumptions and a performance ratio.
- **Weather view:** Retrieve daily sunshine-duration and precipitation data from Open-Meteo when a network connection is available. A simple heuristic adjusts the forecast; it is not a PV performance simulation.
- **Charts:** Show forecast, monthly generation and savings charts using Chart.js.
- **Supplier discovery:** Query OpenStreetMap's Overpass service for nearby tagged places and provide Google Maps search links as a fallback.
- **Report:** Use the browser's print dialog to save the report as a PDF.

## Screens and workflow

1. Search for a home or landmark on the map.
2. Draw the usable rooftop boundary.
3. Select a city and enter the typical monthly electricity bill.
4. Review the system size, panel count, expected generation and financial estimates.
5. Inspect the charts and local map search results.
6. Use **Download report** to print or save a PDF.

## Run locally

The project is a static web app. No backend is required.

```bash
git clone https://github.com/slayer5471/SOLAREX.git
cd SOLAREX
python -m http.server 8000
```

Open [http://localhost:8000](http://localhost:8000) in a browser.

The app loads Leaflet, Leaflet Draw, Chart.js and fonts from external CDNs and calls external map/weather services. An internet connection is therefore required for the full experience. Some features may be unavailable when a third-party service is down or rate-limits requests.

## Automated calculation tests

The panel-sizing, subsidy and monthly-generation calculations are isolated in `solar-core.js` so they can be tested without loading the browser UI. With Node.js 20 or later installed, run:

```bash
npm test
```

GitHub Actions runs this suite on pushes and pull requests to `main`. These tests cover deterministic calculations only; they do not replace browser, map-service, weather-service or engineering validation.

## Technology

| Technology / service | Use |
|---|---|
| HTML, CSS, JavaScript | Browser application |
| Leaflet + Leaflet Draw | Interactive map and roof drawing |
| Chart.js | Forecast, generation and savings charts |
| Node.js built-in test runner | Automated tests for the calculation core |
| Open-Meteo | Daily sunshine-duration and precipitation forecast |
| OpenStreetMap Nominatim | Address search |
| OpenStreetMap Overpass | Nearby tagged supplier/place search |
| Esri World Imagery / map tile providers | Map layers |

## Calculation model and assumptions

The engineering assumptions and pure calculation functions are centralized in `solar-core.js`. They are editable prototype assumptions, not a live tariff or subsidy feed.

| Assumption | Current prototype value |
|---|---:|
| Panel rating | 540 W |
| Nominal panel area | 28 sq ft |
| Roof allowance | 90 sq ft per kW |
| Installation cost | ₹65,000 per kW |
| Performance ratio | 0.78 |
| Emissions factor | 0.71 kg CO₂ per generated kWh |

The main calculation flow is:

- Estimated monthly units = monthly bill ÷ selected city's preset tariff.
- Estimated ideal capacity = monthly units ÷ (city solar hours × performance ratio × 30).
- Ideal panel count is rounded up to whole 540 W panels.
- Maximum panel count is constrained by the available roof area.
- Installed capacity is calculated from the final whole-panel count.
- Annual generation is estimated from installed capacity × city solar hours × performance ratio × 365.

The subsidy calculation is a fixed illustrative slab in the code (₹30,000 per kW for the first 2 kW and ₹18,000 for the next kW, capped at ₹78,000). It does **not** check current scheme rules, consumer eligibility, installation registration, state requirements or the latest official subsidy terms. Do not treat the result as an approved subsidy.

## Data quality and limitations

- City tariffs and solar-hour values are hard-coded in `app.js`; they may be incomplete, outdated or unsuitable for a particular consumer category, tariff slab or DISCOM.
- The application estimates units by dividing the bill by one fixed city tariff. Real bills can include slabs, fixed charges, taxes, fuel adjustments and other components.
- Estimated savings assume generated energy can offset consumption at the selected retail tariff. Export compensation, net-metering rules, time-of-day tariffs and self-consumption are not modelled.
- System cost is a single configurable ₹/kW assumption; equipment, structure, wiring, taxes, maintenance and site-specific costs vary.
- The weather adjustment is a simple heuristic based on sunshine duration and precipitation. It is not a validated irradiance-to-energy model and should not be used for operational forecasting.
- Nearby results are based on OpenStreetMap tags. A result is not necessarily a verified solar installer, and absence of results does not mean no installers operate nearby.
- Map tiles, geocoding, weather and supplier services are third-party services with their own availability, terms and usage policies.
- The app does not perform structural roof assessment, shading analysis, electrical design, grid interconnection review or a certified site survey.

## Suggested validation before real-world use

1. Compare the tariff preset with a recent bill and the applicable DISCOM tariff order.
2. Validate annual energy yield against a recognized PV design tool and site-specific irradiation data.
3. Confirm the current subsidy rules and eligibility on the official government portal.
4. Compare cost and savings with written installer quotations and the DISCOM's net-metering/export rules.
5. Test map drawing, address search, service failures and print layout on desktop and mobile browsers.

## Repository structure

```text
SOLAREX/
├── .github/
│   └── workflows/
│       └── tests.yml
├── tests/
│   └── solar-core.test.js
├── index.html
├── app.js
├── solar-core.js
├── solar.css
├── package.json
└── README.md
```

The page loads `solar-core.js` before `app.js`. The former contains testable calculation logic and shared assumptions; the latter handles the browser interface, charts, maps and external data.

## Contributing

Please open an issue describing the problem or proposed improvement. For calculation changes, include the assumptions, units, an example input and the expected output. Avoid presenting estimates as guaranteed financial or engineering results.

## License

No license file is currently present in this repository. Add an explicit open-source license before granting others permission to reuse or redistribute the code.
