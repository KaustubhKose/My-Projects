# Data and attribution

## Nagpur public contacts

The [District Nagpur hospital directory](https://nagpur.gov.in/public-utility-category/hospitals/) supplied the six names, telephone numbers, addresses and directions coordinates in `src/map.tsx`. This is a directory snapshot checked on 24 December 2026. Confirm changes with the district before refreshing it. The [Maharashtra National Health Mission](https://nhm.maharashtra.gov.in/) lists the emergency medical service number 108. LifeLink does not represent these institutions.

The training sites, queues, assignments, histories, staff, response times and stock are fictional. No real hospital is assigned a simulated availability or quality score.

## Street map and training routes

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The extracted and derived geographic data in `public/nagpur.svg` and `routes.json` is available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The Overpass export used here reported a base timestamp of 2026-12-24T11:35:06Z. The source query follows.

```
[out:json][timeout:40];
(
  way["highway"~"^(motorway|trunk|primary|secondary|tertiary|unclassified|residential)(_link)?$"](21.105,79.025,21.195,79.135);
  way["waterway"="river"](21.105,79.025,21.195,79.135);
  way["railway"="rail"](21.105,79.025,21.195,79.135);
  way["natural"="water"](21.105,79.025,21.195,79.135);
);
out geom;
```

To refresh, export the query as JSON using [Overpass Turbo](https://overpass-turbo.eu/), install NetworkX in the development environment, and run `python tools/build_map.py path-to-export.json` from this folder before rebuilding the frontend. Both derived files are included for normal use.

Training routes follow an undirected street graph with approximate endpoints. They omit traffic, turn restrictions and access rules. The app draws a separate trail of observed positions while a driver shares their device. The map and routes run locally without third-party tile requests.
