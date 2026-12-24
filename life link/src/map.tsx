import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  Ambulance,
  MapPin,
  Hospital,
  LocateFixed,
  Navigation,
  Phone,
  ExternalLink,
  Crosshair,
} from "lucide-react";
import { renderToStaticMarkup } from "react-dom/server";
import { useApp, Empty } from "./shared";
import "./map.css";

const district = "https://nagpur.gov.in/public-utility-category/hospitals/";
const sites = [
  {
    name: "Daga Memorial Hospital",
    address: "Near Agrasen Square, Gandhibagh",
    phone: "0712-2729333",
    pos: [21.153133, 79.103451],
  },
  {
    name: "Government Ayurvedic College and Hospital",
    address: "Chota Tajbag Road, Sakkardara Square",
    phone: "0712-2449198",
    pos: [21.127061, 79.113742],
  },
  {
    name: "Government Dental College and Hospital",
    address: "Medical College Premises, Medical Square",
    phone: "0712-2744496",
    pos: [21.127445, 79.096376],
  },
  {
    name: "Government Medical College and Hospital",
    address: "Medical Square",
    phone: "0712-2701642",
    pos: [21.126002, 79.097003],
  },
  {
    name: "Indira Gandhi Government Medical College and Hospital",
    address: "Central Avenue Road",
    phone: "0712-2725274",
    pos: [21.153434, 79.093965],
  },
  {
    name: "Regional Mental Hospital",
    address: "Pagalkhana Square, Koradi Road",
    phone: "0712-2583176",
    pos: [21.175875, 79.078513],
  },
].map((s, id) => ({ ...s, id }));
const limits = L.latLngBounds([21.105, 79.025], [21.195, 79.135]);
const latlng = (p: number[]) => L.latLng(p[0], p[1]);
const inside = (p: number[]) => limits.contains(latlng(p));
const places: [string, number, number][] = [
  ["Dharampeth", 21.143, 79.052],
  ["Civil Lines", 21.155, 79.068],
  ["Nagpur", 21.149, 79.087],
  ["Sadar", 21.17, 79.077],
  ["Sitabuldi", 21.14, 79.082],
  ["Mahal", 21.142, 79.106],
  ["Dhantoli", 21.13, 79.081],
  ["Ramdaspeth", 21.133, 79.063],
  ["Gandhibagh", 21.16, 79.108],
  ["Itwari", 21.158, 79.12],
  ["Seminary Hills", 21.171, 79.059],
  ["Ajni", 21.118, 79.086],
];
type Point = {
  key: string;
  pos: number[];
  title: string;
  kind: "unit" | "pickup" | "hospital" | "here" | "public" | "load" | "device";
  label?: string;
};
function StreetMap({
  points,
  route,
  focus,
  choose,
  mode,
}: {
  points: Point[];
  route?: number[][];
  focus?: number[];
  choose?: (key: string) => void;
  mode: string;
}) {
  const container = useRef<HTMLDivElement>(null),
    map = useRef<L.Map | null>(null),
    active = useRef<L.LayerGroup | null>(null);
  const [center, reset] = useState(0);
  const pick = useRef(choose);
  pick.current = choose;
  useEffect(() => {
    const el = container.current!;
    const m = L.map(el, {
      attributionControl: false,
      zoomControl: false,
      zoomAnimation: false,
      scrollWheelZoom: false,
      zoomSnap: 0.25,
      zoomDelta: 0.75,
      minZoom: 11.5,
      maxZoom: 16,
      maxBounds: limits.pad(0.15),
      maxBoundsViscosity: 1,
    });
    map.current = m;
    m.setView([21.15, 79.08], 13);
    L.imageOverlay("/nagpur.svg", limits, {
      interactive: false,
      alt: "Nagpur street map",
    }).addTo(m);
    L.control.zoom({ position: "topright" }).addTo(m);
    const labels = L.layerGroup().addTo(m);
    function label() {
      labels.clearLayers();
      places.forEach(([name, x, y], i) => {
        if (m.getZoom() < 13 && i % 2 === 1) return;
        L.marker([x, y], {
          interactive: false,
          keyboard: false,
          icon: L.divIcon({
            className: "place",
            html: name,
            iconSize: [120, 15],
          }),
        }).addTo(labels);
      });
    }
    label();
    m.on("zoomend", label);
    active.current = L.layerGroup().addTo(m);
    const observer = new ResizeObserver(() => m.invalidateSize());
    observer.observe(el);
    return () => {
      observer.disconnect();
      m.remove();
      map.current = null;
    };
  }, []);
  useEffect(() => {
    const g = active.current!;
    g.clearLayers();
    if (route?.length) {
      const coords = route.filter(inside).map(latlng);
      L.polyline(coords, { color: "#0a111f", weight: 8 }).addTo(g);
      L.polyline(coords, {
        color: mode === "Device GPS" ? "#5af6d6" : "#ff5264",
        weight: 4,
      }).addTo(g);
    }
    points
      .filter((p) => inside(p.pos))
      .forEach(({ key, kind, title, pos, label }) => {
        const Icon =
          kind === "here"
            ? Crosshair
            : kind === "unit" || kind === "device"
              ? Ambulance
              : kind === "pickup"
                ? MapPin
                : Hospital;
        const html = renderToStaticMarkup(<span>{label || <Icon />}</span>);
        const marker = L.marker(latlng(pos), {
          title,
          icon: L.divIcon({
            className:
              "pinIcon " +
              kind +
              (kind === "load" && parseInt(label || "0") >= 62
                ? " highLoad"
                : ""),
            html,
            iconSize: [31, 31],
            iconAnchor:
              kind === "public" && key === "2"
                ? [16, 32]
                : kind === "public" && key === "3"
                  ? [16, 0]
                  : [16, 16],
          }),
          zIndexOffset: kind === "device" || kind === "unit" ? 500 : 0,
        }).addTo(g);
        const tooltip = document.createElement("span");
        tooltip.textContent = title;
        marker.bindTooltip(tooltip, { direction: "top", offset: [0, -14] });
        if (kind === "public") marker.on("click", () => pick.current?.(key));
      });
    const moving = points.find(
      (p) =>
        (p.kind === "device" || (p.kind === "unit" && route?.length)) &&
        inside(p.pos),
    );
    if (
      moving &&
      !map.current!.getBounds().pad(-0.08).contains(latlng(moving.pos))
    ) {
      map.current!.panTo(latlng(moving.pos), { animate: false });
    }
  }, [JSON.stringify(points), JSON.stringify(route), mode]);
  useEffect(() => {
    const m = map.current!;
    if (focus && inside(focus)) {
      m.setView(latlng(focus), 14.75);
      return;
    }
    const visible = points
      .filter((p) => inside(p.pos))
      .map((p) => latlng(p.pos));
    if (visible.length)
      m.fitBounds(L.latLngBounds(visible), {
        padding: [40, 45],
        maxZoom: 14.25,
        animate: false,
      });
  }, [center, mode, focus?.join(","), points.map((p) => p.key).join(",")]);
  return (
    <div className="street">
      <div
        ref={container}
        className="streetView"
        aria-label="Interactive map of Nagpur"
      />
      <span className="mapMode">{mode}</span>
      <button
        className="recenter icon"
        title="Reset map"
        aria-label="Reset map"
        onClick={() => reset((n) => n + 1)}
      >
        <LocateFixed />
      </button>
      <a
        className="credit"
        href="https://www.openstreetmap.org/copyright"
        target="_blank"
        rel="noreferrer"
      >
        © OpenStreetMap contributors
      </a>
    </div>
  );
}

export function MapView({ heat = false }: { heat?: boolean }) {
  const { s } = useApp(),
    c = heat ? null : s.case;
  const gps = c?.gps;
  const points: Point[] = s.hospitals
    .filter((h) => !c || h.id === c.hospital)
    .map((h) => ({
      pos: h.pos,
      key: "h" + h.id,
      title: h.name,
      kind: heat ? "load" : "hospital",
      label: heat ? h.load + "%" : undefined,
    }));
  if (c) {
    points.push({
      key: "pickup",
      pos: c.pickup,
      title: c.area,
      kind: "pickup",
    });
    if (c.vehicle != null)
      points.push({
        key: "vehicle",
        pos: gps?.pos || c.pos,
        title: gps ? "Driver device" : "Simulated ambulance",
        kind: gps ? "device" : "unit",
      });
  } else if (!heat) {
    s.fleet
      .filter((a) => a.online && a.verified)
      .forEach((a) =>
        points.push({
          key: "unit" + a.id,
          kind: "unit",
          pos: a.pos,
          title: a.name,
        }),
      );
  }
  const [now, setNow] = useState(Date.now() / 1000);
  useEffect(() => {
    if (!gps) return;
    const timer = setInterval(() => setNow(Date.now() / 1000), 1000);
    return () => clearInterval(timer);
  }, [!!gps]);
  const age = gps ? Math.max(0, Math.round(now - gps.time)) : 0;
  const mode = heat
    ? "Training occupancy"
    : gps
      ? age > 30
        ? "Last known position"
        : "Device GPS"
      : "Training network";
  return (
    <div className="tracker">
      <StreetMap
        mode={mode}
        points={points}
        route={gps ? gps.trail : c?.vehicle != null ? c?.leg : undefined}
      />
      {gps ? (
        <div className="fix">
          <b className={age > 30 ? "warn" : "green"}>
            {age > 30 ? "GPS stale" : "Device GPS"} · {age}s ago
          </b>
          <small>
            {gps.pos.map((v: number) => v.toFixed(5)).join(", ")} · ±
            {gps.accuracy} m
          </small>
          {!inside(gps.pos) && (
            <small>Device outside the central Nagpur map.</small>
          )}
        </div>
      ) : (
        !heat && (
          <div className="legend">
            <span>
              <Hospital /> Training site
            </span>
            <span>
              <Ambulance /> Simulated unit
            </span>
            {c && (
              <span>
                <MapPin /> Pickup
              </span>
            )}
          </div>
        )
      )}
    </div>
  );
}

export function PublicDirectory() {
  const [query, search] = useState(""),
    [selected, set] = useState<number | null>(null),
    [location, locate] = useState<number[] | null>(null),
    [info, report] = useState("");
  function nearby() {
    if (location) {
      locate(null);
      report("");
      return;
    }
    if (!navigator.geolocation) {
      report("Location is unavailable. Search by name or area.");
      return;
    }
    report("Finding your location…");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        locate([coords.latitude, coords.longitude]);
        report(
          "Straight-line distances from your device. Location stays in this tab.",
        );
      },
      () => report("Location unavailable. Search by name or area."),
      { timeout: 12000 },
    );
  }
  const filtered = sites
    .filter((h) =>
      (h.name + " " + h.address).toLowerCase().includes(query.toLowerCase()),
    )
    .map((h) => ({
      ...h,
      km: location ? latlng(location).distanceTo(latlng(h.pos)) / 1000 : 0,
    }))
    .sort((a, b) => a.km - b.km);
  const current = filtered.find((h) => h.id === selected);
  const points: Point[] = filtered.map((h) => ({
    key: String(h.id),
    title: h.name,
    pos: h.pos,
    kind: "public",
    label: String(h.id + 1),
  }));
  if (location)
    points.push({
      pos: location,
      kind: "here",
      key: "me",
      title: "Your device",
    });
  return (
    <div className="publicList">
      <div className="line wrap">
        <div>
          <h2>Nagpur hospital directory</h2>
          <small>Public contacts · No live bed or wait data</small>
        </div>
        <a className="link" href={district} target="_blank" rel="noreferrer">
          District Nagpur <ExternalLink />
        </a>
      </div>
      <div className="line wrap">
        <input
          type="search"
          className="grow"
          aria-label="Search public hospitals"
          value={query}
          onChange={(e) => {
            search(e.target.value);
            set(null);
          }}
          placeholder="Search by hospital or area"
        />
        <button onClick={nearby}>
          <LocateFixed />
          {location ? "Clear location" : "Use my location"}
        </button>
      </div>
      {info && <small role="status">{info}</small>}
      <div className="directorySplit">
        <StreetMap
          mode="Public hospitals"
          points={points}
          focus={current?.pos}
          choose={(k) => set(+k)}
        />
        <div className="siteList">
          {!filtered.length && <Empty>No matching hospitals</Empty>}
          {[
            ...(current ? [current] : []),
            ...filtered.filter((h) => h !== current),
          ].map((h) => (
            <article key={h.id} className={selected === h.id ? "chosen" : ""}>
              <button onClick={() => set(h.id === selected ? null : h.id)}>
                <span>{h.id + 1}</span>
                {h.name}
              </button>
              <small>
                {h.address}
                {location ? " · " + h.km.toFixed(1) + " km" : ""}
              </small>
              <div className="actions">
                <a href={"tel:+91" + h.phone.slice(1).replace("-", "")}>
                  <Phone />
                  {h.phone}
                </a>
                <a
                  href={
                    "https://www.google.com/maps/dir/?api=1&destination=" +
                    h.pos.join(",")
                  }
                  target="_blank"
                  rel="noreferrer"
                >
                  <Navigation />
                  Directions
                </a>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
