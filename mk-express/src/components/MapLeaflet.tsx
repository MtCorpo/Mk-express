import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { LatLng } from '../types/geo';
import type {
  CameraInfo,
  MapLayersState,
  MapTypeOption,
  ThemeMode,
} from '../types/maps';

/**
 * Mapa Leaflet + OpenStreetMap — bez klucza API i bez opłat.
 * Niskopoziomowy wrapper: tworzy mapę, przełącza kafelki (typ mapy,
 * motyw, warstwy) i zgłasza kamerę/kliki. Pinezki, strefy i trasy
 * rysuje MapCanvas na instancji przekazanej przez onReady.
 *
 * Kafelki:
 * - roadmap: OpenStreetMap (jasny) / CARTO dark matter (ciemny motyw)
 * - satellite: Esri World Imagery
 * - hybrid: Esri World Imagery + etykiety CARTO
 * - terrain: OpenTopoMap
 * Warstwy: transit = OpenRailwayMap, bicycling = Waymarked Trails
 * (rowerowe). Natężenie ruchu (traffic) nie ma darmowego odpowiednika
 * bez klucza — przełącznik zostaje w UI, warstwa jest pomijana.
 *
 * Uwaga: publiczne serwery kafelków mają politykę uczciwego użycia
 * (wymagana atrybucja, brak masowego pobierania). Przy większym ruchu
 * przejść na komercyjnego dostawcę albo własny serwer kafelków.
 */
export interface MapLeafletProps {
  center: LatLng;
  zoom: number;
  theme: ThemeMode;
  mapType: MapTypeOption;
  layers: MapLayersState;
  onReady: (map: L.Map | null) => void;
  onCameraChange: (camera: CameraInfo) => void;
  onMapClick?: (location: LatLng) => void;
  className?: string;
}

const OSM_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

function baseTileLayer(mapType: MapTypeOption, theme: ThemeMode): L.TileLayer[] {
  switch (mapType) {
    case 'satellite':
      return [
        L.tileLayer(
          'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
          {
            maxZoom: 19,
            attribution:
              'Tiles &copy; Esri — Source: Esri, Maxar, Earthstar Geographics',
          }
        ),
      ];
    case 'hybrid':
      return [
        L.tileLayer(
          'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
          {
            maxZoom: 19,
            attribution:
              'Tiles &copy; Esri — Source: Esri, Maxar, Earthstar Geographics',
          }
        ),
        L.tileLayer('https://{s}.basemaps.cartocdn.com/light_only_labels/{z}/{x}/{y}{r}.png', {
          maxZoom: 19,
          subdomains: 'abcd',
          attribution: `${OSM_ATTRIBUTION} &copy; <a href="https://carto.com/attributions">CARTO</a>`,
        }),
      ];
    case 'terrain':
      return [
        L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
          maxZoom: 17,
          subdomains: 'abc',
          attribution: `Map data: ${OSM_ATTRIBUTION}, SRTM | Map style: &copy; <a href="https://opentopomap.org">OpenTopoMap</a> (CC-BY-SA)`,
        }),
      ];
    case 'roadmap':
    default:
      return theme === 'dark'
        ? [
            L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
              maxZoom: 19,
              subdomains: 'abcd',
              attribution: `${OSM_ATTRIBUTION} &copy; <a href="https://carto.com/attributions">CARTO</a>`,
            }),
          ]
        : [
            L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
              maxZoom: 19,
              attribution: OSM_ATTRIBUTION,
            }),
          ];
  }
}

function overlayTileLayers(layers: MapLayersState): L.TileLayer[] {
  const overlays: L.TileLayer[] = [];
  if (layers.transit) {
    overlays.push(
      L.tileLayer('https://{s}.tiles.openrailwaymap.org/standard/{z}/{x}/{y}.png', {
        maxZoom: 19,
        subdomains: 'abc',
        opacity: 0.85,
        attribution:
          'Railway data: &copy; <a href="https://www.openrailwaymap.org">OpenRailwayMap</a>',
      })
    );
  }
  if (layers.bicycling) {
    overlays.push(
      L.tileLayer('https://tile.waymarkedtrails.org/cycling/{z}/{x}/{y}.png', {
        maxZoom: 18,
        opacity: 0.9,
        attribution:
          'Cycling routes: &copy; <a href="https://cycling.waymarkedtrails.org">Waymarked Trails</a>',
      })
    );
  }
  // layers.traffic: brak darmowych kafelków ruchu bez klucza API — pomijane.
  return overlays;
}

export function MapLeaflet({
  center,
  zoom,
  theme,
  mapType,
  layers,
  onReady,
  onCameraChange,
  onMapClick,
  className,
}: MapLeafletProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tilesRef = useRef<L.TileLayer[]>([]);
  const callbacksRef = useRef({ onReady, onCameraChange, onMapClick });
  callbacksRef.current = { onReady, onCameraChange, onMapClick };
  const initialViewRef = useRef({ center, zoom });

  // Inicjalizacja mapy (raz)
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const { center: initialCenter, zoom: initialZoom } = initialViewRef.current;
    const map = L.map(containerRef.current, {
      zoomControl: false,
      minZoom: 4,
      maxZoom: 19,
      attributionControl: true,
      scrollWheelZoom: true,
      // Własne przyciski zoomu w MapCanvas; atrybucja OSM zostaje widoczna.
    }).setView([initialCenter.lat, initialCenter.lng], initialZoom);
    map.attributionControl.setPrefix(false);
    mapRef.current = map;

    const emitCamera = () => {
      const c = map.getCenter();
      const b = map.getBounds();
      callbacksRef.current.onCameraChange({
        center: { lat: c.lat, lng: c.lng },
        zoom: map.getZoom(),
        bounds: {
          north: b.getNorth(),
          south: b.getSouth(),
          east: b.getEast(),
          west: b.getWest(),
        },
      });
    };
    map.on('moveend zoomend', emitCamera);
    map.on('click', (e: L.LeafletMouseEvent) => {
      callbacksRef.current.onMapClick?.({ lat: e.latlng.lat, lng: e.latlng.lng });
    });
    // Kontener bywa animowany (rozszerzanie mapy) — przelicz rozmiar.
    const resizeObserver = new ResizeObserver(() => map.invalidateSize());
    resizeObserver.observe(containerRef.current);
    emitCamera();
    callbacksRef.current.onReady(map);

    return () => {
      resizeObserver.disconnect();
      callbacksRef.current.onReady(null);
      map.remove();
      mapRef.current = null;
      tilesRef.current = [];
    };
  }, []);

  // Kafelki bazowe + warstwy (typ mapy / motyw / przełączniki warstw)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    tilesRef.current.forEach((layer) => layer.remove());
    const next = [...baseTileLayer(mapType, theme), ...overlayTileLayers(layers)];
    next.forEach((layer) => layer.addTo(map));
    // Kafelki muszą być pod pinezkami/strefami rysowanymi przez MapCanvas.
    next.forEach((layer) => layer.bringToBack());
    tilesRef.current = next;
  }, [mapType, theme, layers]);

  return (
    <div
      ref={containerRef}
      className={className ?? 'mk-leaflet w-full h-full'}
      role="application"
      aria-label="Mapa MK Express (OpenStreetMap)"
    />
  );
}
