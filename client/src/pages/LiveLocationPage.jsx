import React, { useEffect, useMemo, useRef, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from 'react-leaflet';
import L from 'leaflet';
import { io } from 'socket.io-client';
import {
  MapPin,
  Radio,
  Square,
  AlertTriangle,
  Wifi,
  WifiOff,
  Search,
  Info,
  Crosshair,
  Layers,
  RefreshCw,
  Ruler,
  Users,
  Navigation,
  Phone,
  Compass,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { POI_CATEGORIES, fetchNearbyPois, getCachedPois, getPoiIcon } from '../utils/poiService';

const MUNSIYARI_CENTER = [30.0668, 80.2385];

function createLabeledIcon(color, label) {
  return L.divIcon({
    className: 'custom-pin',
    html: `<div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%);">
      <div style="background:${color};color:#fff;font-size:10px;font-weight:700;padding:2px 6px;border-radius:6px;white-space:nowrap;box-shadow:0 2px 6px rgba(0,0,0,0.3);margin-bottom:2px;">${label}</div>
      <div style="width:14px;height:14px;border-radius:50%;background:${color};border:2.5px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.4);"></div>
    </div>`,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

function haversineMeters(lat1, lon1, lat2, lon2) {
  const R = 6371000;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function MapController({ viewAction }) {
  const map = useMap();
  useEffect(() => {
    if (!viewAction) return;
    if (viewAction.type === 'center' && viewAction.coords) {
      map.flyTo(viewAction.coords, 15, { duration: 0.7 });
    } else if (viewAction.type === 'bounds' && viewAction.points?.length === 2) {
      const bounds = L.latLngBounds(viewAction.points);
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 15 });
    }
  }, [viewAction, map]);
  return null;
}

export default function LiveLocationPage() {
  const { participant, isOnline } = useAuth();
  const [participants, setParticipants] = useState([]);
  const [myLocation, setMyLocation] = useState(null);
  const [selectedId, setSelectedId] = useState('');
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [memberSearch, setMemberSearch] = useState('');
  const [mapLayer, setMapLayer] = useState('satellite');
  const [viewAction, setViewAction] = useState(null);

  const [isSharing, setIsSharing] = useState(false);
  const [fetchingGps, setFetchingGps] = useState(false);
  const [gpsError, setGpsError] = useState('');

  // Nearby Places (POI) state
  const [pois, setPois] = useState([]);
  const [poiFetchedAt, setPoiFetchedAt] = useState(null);
  const [poiLoading, setPoiLoading] = useState(false);
  const [poiError, setPoiError] = useState('');
  const [poiRadiusKm, setPoiRadiusKm] = useState(10);
  const [poiRefMode, setPoiRefMode] = useState('me'); // 'me' | 'selected'
  const [activeCategories, setActiveCategories] = useState(() =>
    POI_CATEGORIES.slice(0, 5).map((c) => c.id)
  );
  const [poiSearch, setPoiSearch] = useState('');

  const watchIdRef = useRef(null);
  const socketRef = useRef(null);
  const selectedIdRef = useRef('');

  useEffect(() => {
    selectedIdRef.current = selectedId;
  }, [selectedId]);

  const fetchLocationFor = async (id, setter) => {
    if (!id || !isOnline) return;
    try {
      const { data } = await api.get(`/locations/${id}/latest`);
      setter(data);
    } catch {
      setter(null);
    }
  };

  useEffect(() => {
    if (!isOnline || !participant?._id) return;

    api
      .get('/participants')
      .then(({ data }) => setParticipants(data))
      .catch(() => {});

    fetchLocationFor(participant._id, setMyLocation);

    const socket = io('https://munshiyari-digital-trip.onrender.com', {
      auth: { mobileNumber: participant.mobileNumber },
      transports: ['websocket', 'polling'],
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      fetchLocationFor(participant._id, setMyLocation);
      if (selectedIdRef.current && selectedIdRef.current !== participant._id) {
        fetchLocationFor(selectedIdRef.current, setSelectedLocation);
      }
    });

    socket.on('location:broadcast', (updated) => {
      const pid = updated?.participant?._id;
      if (!pid) return;
      if (pid === participant._id) {
        setMyLocation(updated);
      }
      if (pid === selectedIdRef.current && pid !== participant._id) {
        setSelectedLocation(updated);
      }
    });

    return () => {
      socket.disconnect();
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, [isOnline, participant?._id, participant?.mobileNumber]);

  useEffect(() => {
    if (!selectedId || selectedId === participant?._id || !isOnline) {
      setSelectedLocation(null);
      return;
    }
    fetchLocationFor(selectedId, setSelectedLocation);
  }, [selectedId, isOnline, participant?._id]);

  const sendLocationPayload = async (pos) => {
    const payload = {
      latitude: pos.coords.latitude,
      longitude: pos.coords.longitude,
      accuracy: Math.round(pos.coords.accuracy),
      timestamp: new Date(pos.timestamp).toISOString(),
    };
    setIsSharing(true);

    try {
      const { data } = await api.post('/locations/update', payload);
      setMyLocation(data);
    } catch {
      // fallback to socket
    }

    if (socketRef.current?.connected) {
      socketRef.current.emit('location:update', payload);
    }
  };

  const handleGpsError = (err) => {
    setFetchingGps(false);
    if (err.code === err.PERMISSION_DENIED) {
      setGpsError('Location Permission Denied: Please allow GPS access in your browser settings.');
    } else if (err.code === err.POSITION_UNAVAILABLE) {
      setGpsError('Location Unavailable: GPS position is currently unavailable.');
    } else {
      setGpsError('Location Unavailable: Unable to retrieve GPS location.');
    }
    setIsSharing(false);
  };

  const startSharing = () => {
    setGpsError('');
    if (!isOnline) {
      setGpsError('Device Offline: Live location sharing requires an internet connection.');
      return;
    }
    if (!('geolocation' in navigator)) {
      setGpsError('Location Unavailable: Geolocation is not supported by your browser.');
      return;
    }

    setFetchingGps(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        setFetchingGps(false);
        await sendLocationPayload(pos);

        if (watchIdRef.current !== null) {
          navigator.geolocation.clearWatch(watchIdRef.current);
        }
        watchIdRef.current = navigator.geolocation.watchPosition(
          sendLocationPayload,
          handleGpsError,
          { enableHighAccuracy: true, maximumAge: 10000, timeout: 15000 }
        );
      },
      handleGpsError,
      { enableHighAccuracy: true, timeout: 15000 }
    );
  };

  const stopSharing = async () => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setIsSharing(false);
    setFetchingGps(false);
    if (socketRef.current?.connected) {
      socketRef.current.emit('location:stop');
    }
    if (isOnline) {
      await api.post('/locations/stop').catch(() => {});
      fetchLocationFor(participant?._id, setMyLocation);
    }
  };

  const getLocStatus = (loc) => {
    if (!isOnline) return 'Device Offline';
    if (!loc || !loc.isSharing) return 'Location Sharing Off';
    if (loc.connectionStatus === 'offline') return 'Device Offline';
    const stale = loc.lastUpdatedAt && Date.now() - new Date(loc.lastUpdatedAt).getTime() > 5 * 60 * 1000;
    if (stale) return 'Last Location: Stale';
    if (typeof loc.latitude !== 'number' || typeof loc.longitude !== 'number') return 'Waiting for Location';
    return 'Location Sharing Active';
  };

  const myStatus = getLocStatus(myLocation);
  const selectedStatus = getLocStatus(selectedLocation);

  const showMyMarker =
    myLocation?.isSharing &&
    typeof myLocation.latitude === 'number' &&
    typeof myLocation.longitude === 'number';

  const showSelectedMarker =
    selectedId &&
    selectedId !== participant?._id &&
    selectedLocation?.isSharing &&
    typeof selectedLocation.latitude === 'number' &&
    typeof selectedLocation.longitude === 'number';

  // Auto-fit bounds when both markers are available
  useEffect(() => {
    if (showMyMarker && showSelectedMarker) {
      setViewAction({
        type: 'bounds',
        points: [
          [myLocation.latitude, myLocation.longitude],
          [selectedLocation.latitude, selectedLocation.longitude],
        ],
      });
    } else if (showMyMarker) {
      setViewAction({ type: 'center', coords: [myLocation.latitude, myLocation.longitude] });
    } else if (showSelectedMarker) {
      setViewAction({ type: 'center', coords: [selectedLocation.latitude, selectedLocation.longitude] });
    }
  }, [showMyMarker, showSelectedMarker, selectedId]);

  const directDistanceMeters = useMemo(() => {
    if (myStatus !== 'Location Sharing Active' || selectedStatus !== 'Location Sharing Active') {
      return null;
    }
    return haversineMeters(
      myLocation.latitude,
      myLocation.longitude,
      selectedLocation.latitude,
      selectedLocation.longitude
    );
  }, [myStatus, selectedStatus, myLocation, selectedLocation]);

  const formatDistance = (meters) => {
    if (meters === null) return null;
    if (meters < 1000) return `${Math.round(meters)} m`;
    return `${(meters / 1000).toFixed(2)} KM`;
  };

  const filteredParticipants = useMemo(() => {
    const q = memberSearch.trim().toLowerCase();
    if (!q) return participants;
    return participants.filter((p) => p.fullName?.toLowerCase().includes(q));
  }, [participants, memberSearch]);

  const selectedParticipant = useMemo(
    () => participants.find((p) => p._id === selectedId) || null,
    [participants, selectedId]
  );

  const myIcon = useMemo(
    () => createLabeledIcon('#2563EB', `MY LOCATION • ${participant?.fullName || 'Me'}`),
    [participant?.fullName]
  );
  const selectedIcon = useMemo(
    () => createLabeledIcon('#EA580C', `SELECTED • ${selectedParticipant?.fullName || 'Member'}`),
    [selectedParticipant?.fullName]
  );

  // Reference coordinates for Nearby Places
  const poiRefCoords = useMemo(() => {
    if (poiRefMode === 'selected' && showSelectedMarker) {
      return { lat: selectedLocation.latitude, lng: selectedLocation.longitude };
    }
    if (showMyMarker) {
      return { lat: myLocation.latitude, lng: myLocation.longitude };
    }
    return null;
  }, [poiRefMode, showMyMarker, showSelectedMarker, myLocation, selectedLocation]);

  useEffect(() => {
    if (!poiRefCoords) return;
    if (!isOnline) {
      const cached = getCachedPois();
      setPois(cached.results || []);
      setPoiFetchedAt(cached.fetchedAt);
      return;
    }

    const timer = setTimeout(async () => {
      setPoiLoading(true);
      setPoiError('');
      try {
        const { fetchedAt, results } = await fetchNearbyPois(
          poiRefCoords.lat,
          poiRefCoords.lng,
          poiRadiusKm * 1000
        );
        setPois(results);
        setPoiFetchedAt(fetchedAt);
      } catch (err) {
        setPoiError('Unable to fetch nearby places right now. Showing cached results if available.');
        const cached = getCachedPois();
        if (cached.results?.length) {
          setPois(cached.results);
          setPoiFetchedAt(cached.fetchedAt);
        }
      } finally {
        setPoiLoading(false);
      }
    }, 600);

    return () => clearTimeout(timer);
  }, [poiRefCoords?.lat, poiRefCoords?.lng, poiRadiusKm, isOnline]);

  const filteredPois = useMemo(() => {
    const q = poiSearch.trim().toLowerCase();
    return pois
      .filter((p) => activeCategories.includes(p.category))
      .filter((p) => !q || p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q))
      .map((p) => ({
        ...p,
        distanceMeters: poiRefCoords
          ? haversineMeters(poiRefCoords.lat, poiRefCoords.lng, p.lat, p.lng)
          : null,
      }))
      .sort((a, b) => (a.distanceMeters ?? Infinity) - (b.distanceMeters ?? Infinity));
  }, [pois, activeCategories, poiSearch, poiRefCoords]);

  const toggleCategory = (id) => {
    setActiveCategories((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]
    );
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Live Team Location</h2>
          <p className="text-sm text-slate-500">
            Two-person live GPS tracking &amp; direct distance calculation.
          </p>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold self-start ${
            isOnline ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
          }`}
        >
          {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
          {isOnline ? 'Online' : 'Device Offline'}
        </span>
      </div>

      {/* Location Sharing Controls */}
      <div className="glass-card rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            {!isSharing ? (
              <button
                onClick={startSharing}
                disabled={!isOnline || fetchingGps}
                className="px-4 py-2 rounded-xl bg-mountain-600 hover:bg-mountain-500 text-white text-xs font-semibold flex items-center gap-2 disabled:opacity-50"
              >
                <MapPin className="w-4 h-4" />
                {fetchingGps ? 'Fetching GPS...' : 'Start Location Sharing'}
              </button>
            ) : (
              <button
                onClick={stopSharing}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold flex items-center gap-2"
              >
                <Square className="w-4 h-4" />
                Stop Location Sharing
              </button>
            )}
            {isSharing && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-100 text-sky-800 text-xs font-bold">
                <Radio className="w-3.5 h-3.5 animate-pulse" />
                Location Sharing Active
              </span>
            )}
          </div>
          <p className="text-[11px] text-slate-500 flex items-center gap-1">
            <Info className="w-3.5 h-3.5 text-mountain-600" />
            Opt-in only. Browser GPS may pause when locked.
          </p>
        </div>
        {gpsError && (
          <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
            {gpsError}
          </div>
        )}
      </div>

      {/* 1 & 2. Map Layer Selector + Interactive Map */}
      <div className="glass-card rounded-2xl overflow-hidden relative z-10">
        <div className="p-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1">
            <Layers className="w-3.5 h-3.5 text-slate-500 mr-1" />
            {[
              { id: 'satellite', label: 'Satellite' },
              { id: 'street', label: 'Street' },
              { id: 'hybrid', label: 'Hybrid' },
              { id: 'terrain', label: 'Terrain' },
            ].map((mode) => (
              <button
                key={mode.id}
                onClick={() => setMapLayer(mode.id)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                  mapLayer === mode.id ? 'bg-navy-900 text-white' : 'bg-white border border-slate-200 text-slate-600'
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {showMyMarker && (
              <button
                onClick={() => setViewAction({ type: 'center', coords: [myLocation.latitude, myLocation.longitude] })}
                className="px-2.5 py-1 rounded-lg bg-blue-600 text-white text-xs font-semibold inline-flex items-center gap-1"
              >
                <Crosshair className="w-3 h-3" /> My Location
              </button>
            )}
            {showSelectedMarker && (
              <button
                onClick={() => setViewAction({ type: 'center', coords: [selectedLocation.latitude, selectedLocation.longitude] })}
                className="px-2.5 py-1 rounded-lg bg-orange-600 text-white text-xs font-semibold inline-flex items-center gap-1"
              >
                <Crosshair className="w-3 h-3" /> Selected Employee
              </button>
            )}
            {showMyMarker && showSelectedMarker && (
              <button
                onClick={() =>
                  setViewAction({
                    type: 'bounds',
                    points: [
                      [myLocation.latitude, myLocation.longitude],
                      [selectedLocation.latitude, selectedLocation.longitude],
                    ],
                  })
                }
                className="px-2.5 py-1 rounded-lg bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1"
              >
                <Users className="w-3 h-3" /> Show Both
              </button>
            )}
          </div>
        </div>

        <div className="h-80 md:h-[420px] w-full">
          <MapContainer center={MUNSIYARI_CENTER} zoom={14} className="h-full w-full">
            {mapLayer === 'satellite' && (
              <TileLayer
                attribution="Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics"
                url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
              />
            )}
            {mapLayer === 'street' && (
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
            )}
            {mapLayer === 'hybrid' && (
              <>
                <TileLayer
                  attribution="Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics"
                  url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
                />
                <TileLayer
                  attribution="Labels &copy; Esri"
                  url="https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}"
                />
              </>
            )}
            {mapLayer === 'terrain' && (
              <TileLayer
                attribution='Map data: &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>, <a href="http://viewfinderpanoramas.org">SRTM</a> | Map style: &copy; <a href="https://opentopomap.org">OpenTopoMap</a>'
                url="https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png"
              />
            )}

            <MapController viewAction={viewAction} />

            {showMyMarker && (
              <>
                {myLocation.accuracy && (
                  <Circle
                    center={[myLocation.latitude, myLocation.longitude]}
                    radius={myLocation.accuracy}
                    pathOptions={{ color: '#2563EB', fillOpacity: 0.12 }}
                  />
                )}
                <Marker position={[myLocation.latitude, myLocation.longitude]} icon={myIcon}>
                  <Popup>
                    <div className="text-xs space-y-1">
                      <p className="font-bold text-blue-700">MY LOCATION</p>
                      <p className="font-semibold">{participant?.fullName}</p>
                      <p>Status: {myStatus}</p>
                      <p>Coords: {myLocation.latitude.toFixed(5)}, {myLocation.longitude.toFixed(5)}</p>
                      <p>Accuracy: ±{myLocation.accuracy ?? 'N/A'}m</p>
                      <p>Updated: {new Date(myLocation.lastUpdatedAt).toLocaleTimeString()}</p>
                    </div>
                  </Popup>
                </Marker>
              </>
            )}

            {showSelectedMarker && (
              <>
                {selectedLocation.accuracy && (
                  <Circle
                    center={[selectedLocation.latitude, selectedLocation.longitude]}
                    radius={selectedLocation.accuracy}
                    pathOptions={{ color: '#EA580C', fillOpacity: 0.12 }}
                  />
                )}
                <Marker position={[selectedLocation.latitude, selectedLocation.longitude]} icon={selectedIcon}>
                  <Popup>
                    <div className="text-xs space-y-1">
                      <p className="font-bold text-orange-700">SELECTED TEAM MEMBER</p>
                      <p className="font-semibold">{selectedParticipant?.fullName}</p>
                      <p>Status: {selectedStatus}</p>
                      <p>Coords: {selectedLocation.latitude.toFixed(5)}, {selectedLocation.longitude.toFixed(5)}</p>
                      <p>Accuracy: ±{selectedLocation.accuracy ?? 'N/A'}m</p>
                      <p>Updated: {new Date(selectedLocation.lastUpdatedAt).toLocaleTimeString()}</p>
                    </div>
                  </Popup>
                </Marker>
              </>
            )}

            {/* Layer 3: Nearby Places (POI) */}
            {filteredPois.map((poi) => (
              <Marker key={poi.id} position={[poi.lat, poi.lng]} icon={getPoiIcon(poi.category)}>
                <Popup>
                  <div className="text-xs space-y-1.5 min-w-[180px]">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                      {poi.category}
                    </span>
                    <p className="font-bold text-slate-900">{poi.name}</p>
                    {poi.distanceMeters !== null && (
                      <p className="text-mountain-600 font-semibold">
                        Direct Distance: {formatDistance(poi.distanceMeters)}
                      </p>
                    )}
                    {poi.address && <p className="text-slate-600">{poi.address}</p>}
                    {poi.openingHours && <p className="text-slate-500">Hours: {poi.openingHours}</p>}
                    <p className="text-[10px] text-slate-400">
                      Source: {poi.source} • {new Date(poi.lastFetchedAt).toLocaleTimeString()}
                    </p>
                    <div className="flex gap-1.5 pt-1">
                      <a
                        href={`https://www.google.com/maps/dir/?api=1&destination=${poi.lat},${poi.lng}`}
                        target="_blank"
                        rel="noreferrer"
                        className="px-2.5 py-1 rounded-lg bg-navy-900 text-white text-[11px] font-semibold"
                      >
                        Get Directions
                      </a>
                      {poi.phone && (
                        <a
                          href={`tel:${poi.phone}`}
                          className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-semibold"
                        >
                          Call
                        </a>
                      )}
                    </div>
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        </div>
      </div>

      {/* 5. Team Member Dropdown */}
      <div className="glass-card rounded-2xl p-5 space-y-3">
        <h3 className="font-bold text-slate-900 text-sm">Select Team Member</h3>
        <div className="grid sm:grid-cols-2 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Filter team member..."
              value={memberSearch}
              onChange={(e) => setMemberSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 text-xs"
            />
          </div>
          <select
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium"
          >
            <option value="">-- Choose another team member ({filteredParticipants.length}) --</option>
            {filteredParticipants.map((p) => (
              <option key={p._id} value={p._id}>
                {p.fullName}
              </option>
            ))}
          </select>
        </div>

        {selectedId === participant?._id && (
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs">
            You are already being shown as My Location. Please select another team member.
          </div>
        )}
      </div>

      {/* 6. Direct Distance Card */}
      {selectedParticipant && selectedId !== participant?._id && (
        <div className="glass-card rounded-2xl p-5 border-l-4 border-mountain-600 space-y-2">
          <div className="flex items-center gap-2 text-mountain-600 font-bold text-xs uppercase tracking-wider">
            <Ruler className="w-4 h-4" />
            <span>Direct Distance (Straight-Line GPS)</span>
          </div>
          {directDistanceMeters !== null ? (
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-2xl font-extrabold text-navy-900">{formatDistance(directDistanceMeters)}</p>
              <p className="text-xs text-slate-500">
                Between <strong>{participant?.fullName}</strong> &amp; <strong>{selectedParticipant.fullName}</strong>
              </p>
            </div>
          ) : (
            <p className="text-xs text-slate-500">
              Direct distance will appear when both you and {selectedParticipant.fullName} have active, non-stale live GPS locations.
            </p>
          )}
        </div>
      )}

      {/* 3 & 4. My Location & Selected Employee Cards */}
      <div className="grid md:grid-cols-2 gap-4">
        <div className="glass-card rounded-2xl p-4 space-y-2 border-t-4 border-blue-600">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-blue-700 uppercase">My Location</span>
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
              {myStatus}
            </span>
          </div>
          <p className="font-bold text-sm text-slate-900">{participant?.fullName}</p>
          {showMyMarker ? (
            <p className="text-xs text-slate-600">
              {myLocation.latitude.toFixed(5)}, {myLocation.longitude.toFixed(5)} • ±{myLocation.accuracy ?? 'N/A'}m •{' '}
              {new Date(myLocation.lastUpdatedAt).toLocaleTimeString()}
            </p>
          ) : (
            <p className="text-xs text-slate-500">Enable Location Sharing above to see your live marker.</p>
          )}
        </div>

        {selectedParticipant && selectedId !== participant?._id && (
          <div className="glass-card rounded-2xl p-4 space-y-2 border-t-4 border-orange-600">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-orange-700 uppercase">Selected Team Member</span>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                {selectedStatus}
              </span>
            </div>
            <p className="font-bold text-sm text-slate-900">{selectedParticipant.fullName}</p>
            {showSelectedMarker ? (
              <div className="space-y-2">
                <p className="text-xs text-slate-600">
                  {selectedLocation.latitude.toFixed(5)}, {selectedLocation.longitude.toFixed(5)} • ±{selectedLocation.accuracy ?? 'N/A'}m •{' '}
                  {new Date(selectedLocation.lastUpdatedAt).toLocaleTimeString()}
                </p>
                <button
                  onClick={() => fetchLocationFor(selectedParticipant._id, setSelectedLocation)}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold inline-flex items-center gap-1"
                >
                  <RefreshCw className="w-3 h-3" /> Refresh
                </button>
              </div>
            ) : (
              <p className="text-xs text-slate-500">This employee has not started location sharing yet.</p>
            )}
          </div>
        )}
      </div>

      {/* Nearby Places Filters & List */}
      <div className="glass-card rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Compass className="w-5 h-5 text-mountain-600" />
            <div>
              <h3 className="font-bold text-slate-900 text-sm">Nearby Places</h3>
              <p className="text-[11px] text-slate-500">
                {poiFetchedAt
                  ? `Last fetched: ${new Date(poiFetchedAt).toLocaleTimeString()}${!isOnline ? ' (Cached / Offline)' : ''}`
                  : 'OpenStreetMap Points of Interest'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={poiRadiusKm}
              onChange={(e) => setPoiRadiusKm(Number(e.target.value))}
              className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold"
            >
              {[2, 5, 10, 20, 50].map((km) => (
                <option key={km} value={km}>{km} KM Radius</option>
              ))}
            </select>
            <select
              value={poiRefMode}
              onChange={(e) => setPoiRefMode(e.target.value)}
              className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold"
            >
              <option value="me">Around My Location</option>
              <option value="selected">Around Selected Employee</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            onClick={() => setActiveCategories(POI_CATEGORIES.map((c) => c.id))}
            className="px-2.5 py-1 rounded-lg bg-navy-900 text-white text-[11px] font-semibold"
          >
            All Places
          </button>
          <button
            onClick={() => setActiveCategories([])}
            className="px-2.5 py-1 rounded-lg bg-slate-200 text-slate-700 text-[11px] font-semibold"
          >
            Clear Filters
          </button>
          {POI_CATEGORIES.map((cat) => {
            const active = activeCategories.includes(cat.id);
            return (
              <button
                key={cat.id}
                onClick={() => toggleCategory(cat.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition ${
                  active ? 'text-white border-transparent' : 'bg-white text-slate-600 border-slate-200'
                }`}
                style={active ? { backgroundColor: cat.color } : undefined}
              >
                {cat.emoji} {cat.label}
              </button>
            );
          })}
        </div>

        {!poiRefCoords ? (
          <p className="text-xs text-slate-500 bg-slate-50 p-3 rounded-xl">
            Enable location sharing to discover nearby places.
          </p>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <h4 className="font-bold text-xs text-slate-700 uppercase tracking-wide">
                Nearby Places Around You ({filteredPois.length})
              </h4>
              <input
                type="text"
                placeholder="Search nearby places..."
                value={poiSearch}
                onChange={(e) => setPoiSearch(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs w-48 sm:w-64"
              />
            </div>

            {poiLoading && <p className="text-xs text-slate-500">Fetching nearby places...</p>}
            {poiError && <p className="text-xs text-amber-700">{poiError}</p>}

            <div className="grid sm:grid-cols-2 gap-2.5 max-h-80 overflow-y-auto pr-1">
              {filteredPois.map((poi) => {
                const catEmoji = POI_CATEGORIES.find((c) => c.id === poi.category)?.emoji || '📍';
                return (
                <div
                  key={poi.id}
                  onClick={() => {
                    setViewAction({ type: 'center', coords: [poi.lat, poi.lng] });
                    window.scrollTo({ top: 180, behavior: 'smooth' });
                  }}
                  className="p-3 rounded-xl bg-slate-50 hover:bg-slate-100 cursor-pointer border border-slate-200/80 flex items-start justify-between gap-2 transition"
                >
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold text-slate-500">{catEmoji} {poi.category}</span>
                    <p className="font-semibold text-xs text-slate-900 truncate">{poi.name}</p>
                    {poi.distanceMeters !== null && (
                      <p className="text-[11px] font-semibold text-mountain-600">
                        Direct Distance: {formatDistance(poi.distanceMeters)}
                      </p>
                    )}
                    {poi.address && <p className="text-[11px] text-slate-500 truncate">{poi.address}</p>}
                  </div>
                  <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                    <a
                      href={`https://www.google.com/maps/dir/?api=1&destination=${poi.lat},${poi.lng}`}
                      target="_blank"
                      rel="noreferrer"
                      className="p-1.5 rounded-lg bg-navy-900 text-white"
                      title="Get Directions"
                    >
                      <Navigation className="w-3.5 h-3.5" />
                    </a>
                    {poi.phone && (
                      <a
                        href={`tel:${poi.phone}`}
                        className="p-1.5 rounded-lg bg-emerald-600 text-white"
                        title="Call"
                      >
                        <Phone className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
