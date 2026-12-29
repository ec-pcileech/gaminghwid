#!/usr/bin/env python3
"""每日记录 Steam 折扣价，输出 prices/<cc>/<appid>.json  → {"pts": [[unix秒, 价格(分), 折扣%], ...]}

GitHub Actions（.github/workflows/prices.yml）:
    on:
      schedule: [{cron: "30 18 * * *"}]
      workflow_dispatch:
    permissions: {contents: write}
    jobs:
      record:
        runs-on: ubuntu-latest
        steps:
          - uses: actions/checkout@v4
          - run: python record_prices.py cn us
          - run: |
              git config user.name bot && git config user.email bot@users.noreply.github.com
              git add prices && git commit -m prices && git push || true
"""
import json, pathlib, re, sys, time, urllib.request

def get(url):
    for attempt in range(4):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "price-recorder"})
            with urllib.request.urlopen(req, timeout=30) as r:
                return json.load(r)
        except Exception:
            time.sleep(10 * (attempt + 1))
    raise SystemExit("Steam request failed: " + url)

def specials(cc):
    found, start, total = {}, 0, 1
    while start < total:
        d = get(f"https://store.steampowered.com/search/results/?query&specials=1&infinite=1&count=100&start={start}&cc={cc}")
        total = d.get("total_count", 0)
        for row in d.get("results_html", "").split('data-ds-appid="')[1:]:
            appid = re.match(r'(\d+)"', row)
            price = re.search(r'data-price-final="(\d+)"', row)
            disc = re.search(r'data-discount="(\d+)"', row)
            if appid and price and disc:
                found[appid[1]] = (int(price[1]), int(disc[1]))
        start += 100
        time.sleep(1.5)
    return found

def ended(appid, cc):
    """折扣结束的游戏：查一次现价。"""
    d = get(f"https://store.steampowered.com/api/appdetails?appids={appid}&cc={cc}&filters=price_overview")
    p = ((d.get(appid) or {}).get("data") or {})
    p = p.get("price_overview") if isinstance(p, dict) else None
    time.sleep(1.6)
    return (p["final"], p["discount_percent"]) if p else None

def main():
    now = int(time.time())
    for cc in sys.argv[1:] or ["us"]:
        root = pathlib.Path("prices") / cc
        root.mkdir(parents=True, exist_ok=True)
        cur = specials(cc)
        checks = 0
        for f in root.glob("*.json"):
            pts = json.loads(f.read_text())["pts"]
            if f.stem not in cur and pts[-1][2] > 0 and checks < 150:  # appdetails 有限流
                checks += 1
                now_price = ended(f.stem, cc)
                if now_price:
                    cur[f.stem] = now_price
        for appid, (cents, disc) in cur.items():
            f = root / f"{appid}.json"
            pts = json.loads(f.read_text())["pts"] if f.exists() else []
            if not pts or pts[-1][1:] != [cents, disc]:
                pts.append([now, cents, disc])
                f.write_text(json.dumps({"pts": pts}, separators=(",", ":")))
        print(cc, len(cur))

if __name__ == "__main__":
    main()
