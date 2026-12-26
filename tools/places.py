"""Join the U.S. Cities Database CSV to the existing county geometry."""
import csv
import json
import sys
from pathlib import Path

root = Path(__file__).resolve().parents[1]
atlas = json.loads((root / "src/atlas.json").read_text())
with open(sys.argv[1], encoding="utf-8", newline="") as source:
    rows = {}
    for row in csv.DictReader(source):
        rows.setdefault((row["STATE_CODE"], row["CITY"].lower()), []).append(row)

state_fips = {"CA": "06", "NV": "32", "OR": "41", "AZ": "04"}


def inside(point, polygon):
    x, y = point

    def ring_contains(ring):
        result = False
        for (ax, ay), (bx, by) in zip(ring, ring[1:]):
            if (ay > y) != (by > y) and x < (bx - ax) * (y - ay) / (by - ay) + ax:
                result = not result
        return result

    return ring_contains(polygon[0]) and not any(map(ring_contains, polygon[1:]))


cities = []
missing = []
for line in (root / "tools/places.txt").read_text().splitlines():
    if line.startswith("#") or not line:
        continue
    if line in state_fips:
        state = line
        continue
    kind, *names = line.split("|")
    for name in names:
        matched = False
        for row in rows.get((state, name.lower()), []):
            point = [float(row["LONGITUDE"]), float(row["LATITUDE"])]
            for county in atlas["provinces"]:
                if not county["id"].startswith(state_fips[state]):
                    continue
                shape = county["shape"]
                polygons = shape["coordinates"]
                if shape["type"] == "Polygon":
                    polygons = [polygons]
                if any(inside(point, poly) for poly in polygons):
                    cities.append([row["ID"], name, county["id"], *point, kind])
                    matched = True
                    break
            if matched:
                break
        if not matched:
            missing.append((state, name))
if missing:
    sys.exit(f"Places outside the atlas or missing from the source: {missing}")
(root / "src/places.json").write_text(
    "[\n" + ",\n".join("  " + json.dumps(row, ensure_ascii=False) for row in cities) + "\n]\n"
)
print(f"Joined {len(cities)} settlement points to county geometry.")
