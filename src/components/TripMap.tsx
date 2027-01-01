"use client";

import "leaflet/dist/leaflet.css";
import type { Map } from "leaflet";
import { useEffect, useRef } from "react";
import type { Road } from "@/domain/model";
import { useI18n } from "@/features/Locale";

/** Where a trip leaves from (ring), where it goes (dot) and the road between them, to look at only. */
export function TripMap({ road }: { road: Road }) {
  const { t } = useI18n();
  const box = useRef<HTMLDivElement>(null);
  // Live reloads hand over an equal road again; the map is only redrawn when it really differs.
  const key = JSON.stringify(road);

  useEffect(() => {
    let map: Map | undefined, gone = false;
    const { from, to, line }: Road = JSON.parse(key);
    // Loaded here: the library needs a browser.
    void import("leaflet").then((L) => {
      if (gone) return;
      map = L.map(box.current!, { scrollWheelZoom: false });
      // OpenStreetMap refuses tiles asked for with no referrer, which the panel sends by default.
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap", referrerPolicy: "strict-origin-when-cross-origin" }).addTo(map);
      map.attributionControl.setPrefix(false);
      const points = [from, to].filter((p) => p !== null);
      map.fitBounds(L.latLngBounds([...points, ...line]), { padding: [24, 24], maxZoom: 13 });
      if (line.length) L.polyline(line, { color: "#0B6E78", weight: 5, interactive: false }).addTo(map);
      if (from) L.circleMarker(from, { radius: 8, color: "#0B6E78", weight: 4, fillColor: "#fff", fillOpacity: 1, interactive: false }).addTo(map);
      if (to) L.circleMarker(to, { radius: 9, color: "#fff", weight: 3, fillColor: "#F4A93B", fillOpacity: 1, interactive: false }).addTo(map);
    });
    return () => {
      gone = true;
      map?.remove();
    };
  }, [key]);

  const minutes = road.minutes;
  const length = [
    road.km !== null && t("map.km", { n: Math.round(road.km) }),
    minutes !== null && (minutes < 60 ? t("map.minutes", { m: minutes }) : t("map.hours", { h: Math.floor(minutes / 60), m: minutes % 60 })),
  ].filter(Boolean).join(" · ");
  const missing = !road.from ? t("map.noFrom") : !road.to ? t("map.noTo") : !road.line.length ? t("map.noRoad") : "";
  return (
    <div>
      {/* Its own stacking layer, so the map's controls stay under dialogs and messages. */}
      <div ref={box} role="application" aria-label={t("trip.map")} className="relative isolate z-0 h-64 w-full overflow-hidden rounded-[18px] border border-field bg-cream" />
      <p className="mt-1 text-sm text-muted">{length || missing}</p>
    </div>
  );
}
