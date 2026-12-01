import json
import re
from datetime import datetime, timezone
from pathlib import Path

import requests
from bs4 import BeautifulSoup

SOURCE_URL = "https://market.isagha.com/prices"
OUTPUT = Path("gold-data.json")
PATTERNS = {
    "24_karat": r"عيار\s*24",
    "22_karat": r"عيار\s*22",
    "21_karat": r"عيار\s*21",
    "18_karat": r"عيار\s*18",
    "14_karat": r"عيار\s*14",
}


def fetch_prices():
    response = requests.get(
        SOURCE_URL,
        headers={"User-Agent": "Mozilla/5.0 (compatible; EQUINOXTracker/1.0)"},
        timeout=30,
    )
    response.raise_for_status()

    page_text = BeautifulSoup(response.content, "html.parser").get_text(" ", strip=True)
    prices = {}

    for name, pattern in PATTERNS.items():
        match = re.search(pattern, page_text)
        if not match:
            continue

        remaining_text = page_text[match.end():]
        for number_match in re.finditer(r"([\d,]+(?:\.\d+)?)", remaining_text):
            raw = number_match.group(1).replace(",", "")
            try:
                price = float(raw)
            except ValueError:
                continue

            if price > 100:
                prices[name] = {"price": price, "currency": "EGP"}
                break

    return prices


def main():
    existing = {
        "success": False,
        "timestamp": None,
        "source": SOURCE_URL,
        "data": {},
        "history": [],
    }
    if OUTPUT.exists():
        try:
            existing = json.loads(OUTPUT.read_text(encoding="utf-8"))
        except json.JSONDecodeError:
            pass

    try:
        prices = fetch_prices()
    except Exception as error:
        print(f"Could not update prices: {error}")
        OUTPUT.write_text(json.dumps(existing, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        raise

    if not prices:
        raise RuntimeError("No valid gold prices were found on the source page")

    timestamp = datetime.now(timezone.utc).isoformat(timespec="seconds")
    history = existing.get("history", [])

    today = datetime.now(timezone.utc).date().isoformat()
    cutoff = datetime.now(timezone.utc).date().toordinal() - 365
    history = [
        entry for entry in history
        if datetime.fromisoformat(entry["timestamp"].replace("Z", "+00:00")).date().toordinal() >= cutoff
    ]

    history_entry = {"timestamp": timestamp, "date": today, "data": prices}
    if history and history[-1].get("date") == today:
        history[-1] = history_entry
    else:
        history.append(history_entry)

    history = history[-365:]
    output = {
        "success": True,
        "timestamp": timestamp,
        "source": SOURCE_URL,
        "data": prices,
        "history": history,
    }
    OUTPUT.write_text(json.dumps(output, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Updated {len(prices)} gold prices")


if __name__ == "__main__":
    main()
