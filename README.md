# EQUINOX Tracker

A responsive Egypt gold-price dashboard that gets its prices directly from iSagha through a GitHub Actions scraper.

## How it updates

The workflow `.github/workflows/update-gold-prices.yml` runs every 15 minutes and executes `update_prices.py`. The scraper reads `https://market.isagha.com/prices`, writes `gold-data.json`, and GitHub commits it back to the repository.

No API server, API key, or third-party proxy is required. GitHub Pages serves the JSON just like any other static file.

## Enable updates

1. Push this project to GitHub.
2. Open the repository's **Actions** tab.
3. Enable workflows if GitHub asks.
4. Select **Update Egypt gold prices** and run it once using **Run workflow**.
5. The workflow will create the first `gold-data.json` snapshot.

## Publish with GitHub Pages

1. Open **Settings → Pages**.
2. Under **Build and deployment**, select **Deploy from a branch**.
3. Select `main` and `/ (root)`.
4. Save.

## Price history

The workflow stores one price snapshot per day in `gold-data.json` for up to 365 entries. GitHub Pages chart history is therefore real source data, not fabricated demo values.
