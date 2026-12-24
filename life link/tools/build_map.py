"""Compile an Overpass JSON export into the offline map and exercise paths.
Run from the project root with NetworkX installed. See SOURCES.md for query.
"""
import json
import sys
import math
from collections import defaultdict
from pathlib import Path

import networkx as nx

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from engine import initial, LOCATIONS

ways = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))["elements"]
paths = defaultdict(list)
roads = nx.Graph()
points = {}


def project(lat, lon):
    return round((lon - 79.025) * 20750), round((21.195 - lat) * 22222)


for way in ways:
    tags = way["tags"]
    kind = tags.get("highway", "").split("_")[0]
    key = ("water" if "natural" in tags else "river" if "waterway" in tags else
           "rail" if "railway" in tags else "street" if kind in ("residential", "unclassified")
           else "avenue" if kind in ("secondary", "tertiary") else "highway")
    line = []
    last = None
    for node, p in zip(way["nodes"], way["geometry"]):
        coord = [round(p["lat"], 6), round(p["lon"], 6)]
        xy = project(*coord)
        if line and xy == line[-1] and not kind:
            continue
        line.append(xy)
        if kind:
            points[node] = coord
            if last is not None:
                roads.add_edge(last, node, weight=math.dist(project(*points[last]), xy))
            last = node
    paths[key].append("M" + " ".join(f"{x},{y}" for x,y in line))

svg = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2283 2000" preserveAspectRatio="none">',
       '<title>Nagpur • © OpenStreetMap contributors • ODbL 1.0</title>',
       '<rect width="100%" height="100%" fill="#10151d"/>']
for key, stroke, width in [
    ("water","#163451", 1), ("river","#163451", 5), ("street","#242e3c",1.7),
    ("rail","#3b3446",2.6), ("avenue","#3b4757",3.5), ("highway","#505d6e",5)
]:
    fill = stroke if key == "water" else "none"
    svg.append(f'<path stroke="{stroke}" stroke-width="{width}" fill="{fill}" d="{"".join(paths[key])}"/>')
Path("public/nagpur.svg").write_text("\n".join(svg + ["</svg>"]),encoding="utf-8")

# Precomputed undirected exercise paths only. These are not navigation instructions.
connected = max(nx.connected_components(roads),key=len)
state = initial()
routes = {}
for area, pickup in LOCATIONS.items():
    nearest = min(connected,key=lambda n: math.dist(points[n],pickup))
    routes[area] = {}
    for group in ("fleet","hospitals"):
        legs = []
        for item in state[group]:
            dest = item["pos"]
            end = min(connected,key=lambda n: math.dist(points[n],dest))
            leg = [pickup]+[points[n] for n in nx.shortest_path(roads,nearest,end,weight="weight")]+[dest]
            legs.append(leg[::-1] if group=="fleet" else leg)
        routes[area][group] = legs
Path("routes.json").write_text(json.dumps(routes,separators=(",",":")),encoding="utf-8")
