# Trip planner

## Sub-features

- Charlotte, NC → Chicago, IL demo route with a cached geometry fallback
- Tolls / no-tolls comparison with duration and mileage
- Automatic rest stops at 2.0, 2.5, or 3.0 hour pacing
- Departure dial with a weather track and a dynamic `aria-valuetext`
- Weather callout that suggests an earlier dry departure
- Stop detail card with an hourly forecast
- Crew panel matching amenities to babies, children, and dogs
- Saved trips sheet and sign-in dialog
- Map bounded to the continental US, with one pin button per stop

## How to get to it (user POV)

Open `/?depart=420&route=tolls&pace=2.5` for the demo planner, or `/map`. From the demo dashboard, pick a route card or "Plan a trip".

## Driving it with Playwright

`drive.mjs` contains the full journey. The core handles:

```js
const itinerary = page.getByRole('complementary', { name: 'Route plan and weather timeline' })
const slider = page.getByRole('slider', { name: /Departure time/ })
await itinerary.getByText('755 mi · 11h 40m').waitFor()
await itinerary.getByRole('button', { name: /^No tolls/ }).click()
await itinerary.getByText('772 mi · 12h 15m').waitFor()
await slider.focus()
await slider.press('ArrowRight')
```

## Gotchas

- Without the network, planning stays on the demo route. Custom routes need OSRM, Open-Meteo, and Nominatim.
- `buildWeatherTrack` covers `[4:00 AM, 4:00 PM)` in half-open segments, so the 4:00 PM departure has no segment. An uncolored dial at the max is that boundary, not necessarily a regression.
- Pin buttons are real `<button>` elements inside Leaflet div icons; select them by role within the map region.
