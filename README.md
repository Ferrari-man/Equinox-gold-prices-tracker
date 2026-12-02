# EQUINOX Tracker

A responsive Egypt gold-price dashboard that gets its prices directly from iSagha through a GitHub Actions scraper.

## How it updates

The workflow `.github/workflows/update-gold-prices.yml` runs every 15 minutes and executes `update_prices.py`. The scraper reads `https://market.isagha.com/prices`, writes `gold-data.json`, and GitHub commits it back to the repository.

No API server, API key, or third-party proxy is required. GitHub Pages serves the JSON just like any other static file.

