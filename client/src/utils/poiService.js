import L from 'leaflet';

export const POI_CATEGORIES = [
  { id: 'Hospital', label: 'Hospitals', emoji: '🏥', color: '#DC2626' },
  { id: 'Pharmacy', label: 'Medical Stores', emoji: '💊', color: '#059669' },
  { id: 'Police Station', label: 'Police Stations', emoji: '🚔', color: '#1E3A8A' },
  { id: 'Petrol Pump', label: 'Petrol Pumps', emoji: '⛽', color: '#D97706' },
  { id: 'Fire Station', label: 'Fire Stations', emoji: '🚒', color: '#EA580C' },
  { id: 'ATM', label: 'ATMs / Banks', emoji: '🏧', color: '#0D9488' },
  { id: 'Restaurant', label: 'Restaurants', emoji: '🍽️', color: '#E11D48' },
  { id: 'Hotel', label: 'Hotels', emoji: '🏨', color: '#4F46E5' },
  { id: 'Public Toilet', label: 'Public Toilets', emoji: '🚻', color: '#475569' },
  { id: 'Bus Station', label: 'Bus Stations', emoji: '🚌', color: '#7C3AED' },
];

const iconCache = {};
export function getPoiIcon(categoryId) {
  if (iconCache[categoryId]) return iconCache[categoryId];
  const cat = POI_CATEGORIES.find((c) => c.id === categoryId) || POI_CATEGORIES[0];
  const icon = L.divIcon({
    className: 'poi-pin',
    html: `<div style="width:30px;height:30px;border-radius:50%;background:${cat.color};border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.4);display:flex;align-items:center;justify-content:center;font-size:15px;transform:translate(-50%,-50%);">${cat.emoji}</div>`,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
  iconCache[categoryId] = icon;
  return icon;
}

function classifyElement(tags = {}) {
  if (tags.amenity === 'hospital' || tags.healthcare === 'hospital') return 'Hospital';
  if (tags.amenity === 'pharmacy') return 'Pharmacy';
  if (tags.amenity === 'police') return 'Police Station';
  if (tags.amenity === 'fuel') return 'Petrol Pump';
  if (tags.amenity === 'fire_station') return 'Fire Station';
  if (tags.amenity === 'atm' || tags.amenity === 'bank') return 'ATM';
  if (tags.amenity === 'restaurant') return 'Restaurant';
  if (tags.tourism === 'hotel') return 'Hotel';
  if (tags.amenity === 'toilets') return 'Public Toilet';
  if (tags.amenity === 'bus_station') return 'Bus Station';
  return null;
}

export async function fetchNearbyPois(lat, lng, radiusMeters) {
  const endpoint = import.meta.env.VITE_OVERPASS_URL || 'https://overpass-api.de/api/interpreter';
  const query = `
    [out:json][timeout:15];
    (
      node["amenity"~"hospital|pharmacy|police|fuel|fire_station|atm|restaurant|toilets|bus_station"](around:${radiusMeters},${lat},${lng});
      way["amenity"~"hospital|pharmacy|police|fuel|fire_station|atm|restaurant|toilets|bus_station"](around:${radiusMeters},${lat},${lng});
      node["tourism"="hotel"](around:${radiusMeters},${lat},${lng});
      way["tourism"="hotel"](around:${radiusMeters},${lat},${lng});
    );
    out center 100;
  `;

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `data=${encodeURIComponent(query)}`,
  });

  if (!res.ok) {
    throw new Error(`Places provider returned ${res.status}`);
  }

  const json = await res.json();
  const fetchedAt = new Date().toISOString();
  const seen = new Set();
  const results = [];

  for (const el of json.elements || []) {
    const osmId = `${el.type}/${el.id}`;
    if (seen.has(osmId)) continue;
    const category = classifyElement(el.tags);
    if (!category) continue;

    const pLat = el.lat ?? el.center?.lat;
    const pLng = el.lon ?? el.center?.lon;
    if (typeof pLat !== 'number' || typeof pLng !== 'number') continue;

    seen.add(osmId);
    const tags = el.tags || {};
    const addressParts = [tags['addr:street'], tags['addr:city'], tags['addr:postcode']].filter(Boolean);

    results.push({
      id: osmId,
      name: tags.name || `${category} (Unnamed)`,
      category,
      lat: pLat,
      lng: pLng,
      address: tags['addr:full'] || addressParts.join(', ') || '',
      phone: tags.phone || tags['contact:phone'] || '',
      openingHours: tags.opening_hours || '',
      source: 'OpenStreetMap (Overpass API)',
      lastFetchedAt: fetchedAt,
    });
  }

  localStorage.setItem('mrc_cached_pois', JSON.stringify({ fetchedAt, results }));
  return { fetchedAt, results };
}

export function getCachedPois() {
  try {
    const raw = localStorage.getItem('mrc_cached_pois');
    return raw ? JSON.parse(raw) : { fetchedAt: null, results: [] };
  } catch {
    return { fetchedAt: null, results: [] };
  }
}
