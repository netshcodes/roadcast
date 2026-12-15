# Home and welcome

## Sub-features

- Welcome gate with Sign in / Create account tabs
- "Try demo mode" enters the dashboard as the Demo user
- Sign out returns to the welcome gate

## How to get to it (user POV)

Open the root URL. Choose "Try demo mode" to enter the demo dashboard as Demo; sign out to go back.

## Driving it with Playwright

```js
await page.goto(baseUrl, { waitUntil: 'domcontentloaded' })
await page
  .getByRole('heading', { name: 'Plan road trips around the weather, not into it' })
  .waitFor()
await page.getByRole('button', { name: /Try demo mode/ }).click()
await page.getByRole('heading', { name: 'Where are you headed next?' }).waitFor()
await page.getByRole('button', { name: 'Sign out' }).click()
```

## Gotchas

- Demo mode makes no backend calls, so it is the reliable path when no local backend is running.
- The Vite server binds `localhost`; `127.0.0.1` can refuse the connection.
