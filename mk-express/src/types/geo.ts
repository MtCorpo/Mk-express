// Typy geograficzne bez zależności od Google Maps.
export interface LatLng {
  lat: number;
  lng: number;
}

export interface LatLngBounds {
  north: number;
  south: number;
  east: number;
  west: number;
}

/**
 * Podpowiedź adresu z Nominatim (OpenStreetMap) — zamiennik
 * dawnego PlacePrediction z Google. Lokalizacja jest znana od razu,
 * więc wybór podpowiedzi nie wymaga drugiego zapytania.
 */
export interface AddressPrediction {
  placeId: string;
  label: string;
  mainText: string;
  secondaryText: string;
  location: LatLng;
}
