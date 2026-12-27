import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import {
  Phone,
  Navigation,
  ShieldAlert,
  ArrowLeft,
  Mail,
  MapPin,
  Building2,
  Shield,
  Layers,
  Bus,
  Users,
  Wifi,
  WifiOff,
  Crosshair,
  HeartPulse,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { cacheCollection, retreatDb } from '../db/retreatDb';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const MUNSIYARI_CENTER = [30.068, 80.2375];

function MapFocus({ center }) {
  const map = useMap();
  useEffect(() => {
    if (center) {
      map.flyTo(center, 15, { duration: 0.8 });
    }
  }, [center, map]);
  return null;
}

export default function EmergencyPage() {
  const { participant, isOnline, lastSynced, refreshSyncTime } = useAuth();
  const [contacts, setContacts] = useState([]);
  const [vehicle, setVehicle] = useState(null);
  const [coordinators, setCoordinators] = useState([]);
  const [participants, setParticipants] = useState([]);
  const [myCoords, setMyCoords] = useState(null);
  const [mapCenter, setMapCenter] = useState(null);
  const [mapLayer, setMapLayer] = useState('street'); // street by default per requirements

  const loadAll = async () => {
    try {
      if (isOnline) {
        const [emRes, vehRes] = await Promise.all([
          api.get('/emergency'),
          api.get('/vehicle'),
        ]);
        setContacts(emRes.data);
        setVehicle(vehRes.data);
        await cacheCollection('emergencyContacts', emRes.data);
        if (vehRes.data) await retreatDb.vehicle.put({ key: 'primary', ...vehRes.data });

        if (participant) {
          const [partRes, respRes] = await Promise.all([
            api.get('/participants'),
            api.get('/responsibilities'),
          ]);
          setParticipants(partRes.data || []);
          setCoordinators(respRes.data?.coordinators || []);
          await cacheCollection('participants', partRes.data || []);
          await cacheCollection('coordinators', respRes.data?.coordinators || []);
        }
        await refreshSyncTime();
      } else {
        setContacts(await retreatDb.emergencyContacts.toArray());
        setVehicle(await retreatDb.vehicle.get('primary'));
        if (participant) {
          setParticipants(await retreatDb.participants.toArray());
          setCoordinators(await retreatDb.coordinators.toArray());
        }
      }
    } catch {
      setContacts(await retreatDb.emergencyContacts.toArray());
      setVehicle(await retreatDb.vehicle.get('primary'));
    }
  };

  useEffect(() => {
    loadAll();
  }, [isOnline, participant?._id]);

  const locateMe = () => {
    if (!('geolocation' in navigator)) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      const coords = [pos.coords.latitude, pos.coords.longitude];
      setMyCoords(coords);
      setMapCenter(coords);
    });
  };

  const policeStation = contacts.find((c) => c.name === 'Munsiyari Police Station');
  const chcMunsiyari = contacts.find((c) => c.name === 'Community Health Centre (CHC) Munsiyari');
  const referralHospital = contacts.find((c) => c.name === 'B.D. Pandey District Hospital, Pithoragarh');

  const mapFacilities = [policeStation, chcMunsiyari, referralHospital].filter(
    (f) => f?.coordinates?.lat && f?.coordinates?.lng
  );

  const focusOnMap = (fac) => {
    if (fac?.coordinates?.lat && fac?.coordinates?.lng) {
      setMapCenter([fac.coordinates.lat, fac.coordinates.lng]);
      document.getElementById('emergency-map')?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="max-w-5xl mx-auto p-4 md:p-0 space-y-6">
      {!participant && (
        <Link to="/login" className="inline-flex items-center gap-1.5 text-sm font-medium text-mountain-600">
          <ArrowLeft className="w-4 h-4" />
          Back to Login
        </Link>
      )}

      {/* Header */}
      <div className="p-5 rounded-2xl bg-red-600 text-white shadow-lg flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-6 h-6" />
            <h2 className="text-xl font-bold">Emergency Center</h2>
          </div>
          <p className="text-xs text-red-100 mt-1">
            Verified local emergency facilities • Accessible offline &amp; without login.
          </p>
        </div>
        <div className="flex flex-col items-end gap-1 text-xs">
          <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-semibold ${isOnline ? 'bg-white/20 text-white' : 'bg-amber-400 text-slate-900'}`}>
            {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
            {isOnline ? 'Online' : 'Offline Mode'}
          </span>
          {lastSynced && (
            <span className="text-[11px] text-red-100">
              Synced: {new Date(lastSynced).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
          )}
        </div>
      </div>

      {/* 1. Emergency Quick Dial */}
      <section className="space-y-2.5">
        <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide">Emergency Quick Dial</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <a href="tel:112" className="p-4 rounded-2xl bg-red-600 hover:bg-red-700 text-white font-bold text-sm flex items-center justify-between shadow">
            <span>Police Emergency – 112</span>
            <Phone className="w-5 h-5" />
          </a>
          <a href="tel:108" className="p-4 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm flex items-center justify-between shadow">
            <span>Ambulance – 108</span>
            <Phone className="w-5 h-5" />
          </a>
          <a href="tel:9410392500" className="p-4 rounded-2xl bg-navy-900 hover:bg-navy-800 text-white font-bold text-sm flex items-center justify-between shadow">
            <span>Munsiyari Police – 9410392500</span>
            <Phone className="w-5 h-5" />
          </a>
          <a href="tel:05961222221" className="p-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center justify-between shadow">
            <span>CHC Munsiyari – 05961-222221</span>
            <Phone className="w-5 h-5" />
          </a>
        </div>
      </section>

      {/* 2. Nearest Police Station */}
      {policeStation && (
        <section className="glass-card rounded-2xl p-5 space-y-3 border-l-4 border-navy-900">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-navy-900" />
              <h3 className="text-lg font-bold text-slate-900">{policeStation.name}</h3>
            </div>
            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
              Nearest Police Station
            </span>
          </div>
          <p className="text-xs text-slate-600">{policeStation.address}</p>
          <div className="text-xs text-slate-700 space-y-1 bg-slate-50 p-3 rounded-xl">
            <p><strong>Officer:</strong> {policeStation.officerName} ({policeStation.officerDesignation})</p>
            <p><strong>Published Officer Contact:</strong> {policeStation.phoneNumber} <span className="text-slate-400">(verify locally if needed)</span></p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a href="tel:9410392500" className="px-4 py-2 rounded-xl bg-navy-900 text-white text-xs font-semibold inline-flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5" /> Call Police (9410392500)
            </a>
            <a href="tel:112" className="px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-semibold inline-flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5" /> Emergency 112
            </a>
            <a href={policeStation.directionsUrl} target="_blank" rel="noreferrer" className="px-4 py-2 rounded-xl bg-slate-100 text-slate-800 text-xs font-semibold inline-flex items-center gap-1.5">
              <Navigation className="w-3.5 h-3.5" /> Get Directions
            </a>
            <button onClick={() => focusOnMap(policeStation)} className="px-4 py-2 rounded-xl bg-sky-50 text-sky-700 text-xs font-semibold inline-flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5" /> View on Map
            </button>
          </div>
        </section>
      )}

      {/* 3. Nearest Government Hospital */}
      {chcMunsiyari && (
        <section className="glass-card rounded-2xl p-5 space-y-3 border-l-4 border-emerald-600">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <Building2 className="w-5 h-5 text-emerald-700" />
              <h3 className="text-lg font-bold text-slate-900">{chcMunsiyari.name}</h3>
            </div>
            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
              {chcMunsiyari.facilityType}
            </span>
          </div>
          <p className="text-xs text-slate-600">{chcMunsiyari.address}</p>
          <div className="text-xs text-slate-700 space-y-1 bg-slate-50 p-3 rounded-xl">
            <p><strong>Official Hospital Telephone:</strong> {chcMunsiyari.phoneNumber}</p>
            <p><strong>Official Email:</strong> {chcMunsiyari.email}</p>
            <p><strong>MOIC:</strong> {chcMunsiyari.officerName} ({chcMunsiyari.officerDesignation})</p>
            <p><strong>Published MOIC Mobile:</strong> {chcMunsiyari.alternatePhone}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a href="tel:05961222221" className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold inline-flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5" /> Call Hospital (05961-222221)
            </a>
            <a href="tel:7011030645" className="px-4 py-2 rounded-xl bg-teal-700 text-white text-xs font-semibold inline-flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5" /> Call MOIC (7011030645)
            </a>
            <a href="tel:108" className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold inline-flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5" /> Ambulance 108
            </a>
            <a href={`mailto:${chcMunsiyari.email}`} className="px-4 py-2 rounded-xl bg-slate-100 text-slate-800 text-xs font-semibold inline-flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5" /> Email Hospital
            </a>
            <a href={chcMunsiyari.directionsUrl} target="_blank" rel="noreferrer" className="px-4 py-2 rounded-xl bg-slate-100 text-slate-800 text-xs font-semibold inline-flex items-center gap-1.5">
              <Navigation className="w-3.5 h-3.5" /> Get Directions
            </a>
            <button onClick={() => focusOnMap(chcMunsiyari)} className="px-4 py-2 rounded-xl bg-sky-50 text-sky-700 text-xs font-semibold inline-flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5" /> View on Map
            </button>
          </div>
        </section>
      )}

      {/* 4. Nearest Major Referral Hospital */}
      {referralHospital && (
        <section className="glass-card rounded-2xl p-5 space-y-3 border-l-4 border-amber-500">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h3 className="text-base font-bold text-slate-900">{referralHospital.name}</h3>
            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800">
              {referralHospital.facilityType}
            </span>
          </div>
          <p className="text-xs text-slate-600">{referralHospital.address}</p>
          <p className="text-xs text-slate-700"><strong>Official Listed Telephone:</strong> {referralHospital.phoneNumber}</p>
          <div className="flex flex-wrap gap-2">
            <a href="tel:05964225687" className="px-4 py-2 rounded-xl bg-amber-600 text-white text-xs font-semibold inline-flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5" /> Call (05964-225687)
            </a>
            <a href={referralHospital.directionsUrl} target="_blank" rel="noreferrer" className="px-4 py-2 rounded-xl bg-slate-100 text-slate-800 text-xs font-semibold inline-flex items-center gap-1.5">
              <Navigation className="w-3.5 h-3.5" /> Get Directions
            </a>
            <button onClick={() => focusOnMap(referralHospital)} className="px-4 py-2 rounded-xl bg-sky-50 text-sky-700 text-xs font-semibold inline-flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5" /> View on Map
            </button>
          </div>
        </section>
      )}

      {/* 5. Nearby Emergency Facilities Map */}
      <section id="emergency-map" className="glass-card rounded-2xl overflow-hidden relative z-10">
        <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-bold text-slate-900 text-sm">Nearby Emergency Facilities</h3>
          <div className="flex items-center gap-2">
            <button
              onClick={locateMe}
              className="px-2.5 py-1 rounded-lg bg-sky-50 text-sky-700 text-xs font-semibold inline-flex items-center gap-1"
            >
              <Crosshair className="w-3.5 h-3.5" /> My Location
            </button>
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
              <Layers className="w-3.5 h-3.5 text-slate-500 ml-1" />
              <button
                onClick={() => setMapLayer('street')}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${mapLayer === 'street' ? 'bg-navy-900 text-white' : 'text-slate-600'}`}
              >
                Street
              </button>
              <button
                onClick={() => setMapLayer('satellite')}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${mapLayer === 'satellite' ? 'bg-navy-900 text-white' : 'text-slate-600'}`}
              >
                Satellite
              </button>
            </div>
          </div>
        </div>
        <div className="h-80 w-full">
          <MapContainer center={MUNSIYARI_CENTER} zoom={14} className="h-full w-full">
            {mapLayer === 'street' ? (
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
            ) : (
              <TileLayer
                attribution="Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics"
                url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
              />
            )}
            <MapFocus center={mapCenter} />
            {myCoords && (
              <Marker position={myCoords}>
                <Popup>Your Current Location</Popup>
              </Marker>
            )}
            {mapFacilities.map((fac) => (
              <Marker key={fac._id || fac.name} position={[fac.coordinates.lat, fac.coordinates.lng]}>
                <Popup>
                  <div className="text-xs space-y-1">
                    <p className="font-bold">{fac.name}</p>
                    <p>{fac.address}</p>
                    <p>Phone: {fac.phoneNumber}</p>
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        </div>
      </section>

      {/* 6. Vehicle & Driver Emergency Card */}
      {vehicle && (
        <section className="glass-card rounded-2xl p-5 space-y-3 border-l-4 border-mountain-600">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Bus className="w-5 h-5 text-mountain-600" />
              <h3 className="font-bold text-slate-900">Vehicle &amp; Driver Emergency Info</h3>
            </div>
            <span className="px-3 py-1 rounded-xl bg-navy-900 text-white text-xs font-bold">
              {vehicle.registrationNumber}
            </span>
          </div>
          <p className="text-xs text-slate-600">
            <strong>Driver:</strong> {vehicle.driverName} • <strong>Vehicle:</strong> {vehicle.vehicleType}
          </p>
          <a
            href={`tel:${vehicle.driverMobile}`}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
          >
            <Phone className="w-3.5 h-3.5" /> Call Driver ({vehicle.driverMobile})
          </a>
        </section>
      )}

      {/* 7. Coordinator & Participant Emergency Directory (Authenticated Only) */}
      {participant && coordinators.length > 0 && (
        <section className="glass-card rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-navy-900" />
            <h3 className="font-bold text-slate-900">Coordinator Emergency Directory</h3>
          </div>
          <div className="grid sm:grid-cols-2 gap-2.5">
            {coordinators
              .filter((c) => c.name !== 'SURAJ KUSHWAHA')
              .map((c) => (
                <div key={c._id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-xs text-slate-900 truncate">{c.name}</p>
                    <p className="text-[11px] text-slate-500 truncate">{c.role}</p>
                  </div>
                  {c.mobileNumber && c.mobileNumber !== 'Pending Verification' && (
                    <a href={`tel:${c.mobileNumber}`} className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-[11px] font-semibold shrink-0">
                      Call
                    </a>
                  )}
                </div>
              ))}
          </div>
        </section>
      )}

      {participant && participants.some((p) => p.emergencyContacts?.length > 0 || p.specialHealthRequirements) && (
        <section className="glass-card rounded-2xl p-5 space-y-3">
          <h3 className="font-bold text-slate-900 text-sm">Authorized Participant Emergency Contacts</h3>
          <div className="grid sm:grid-cols-2 gap-2.5">
            {participants
              .filter((p) => p.emergencyContacts?.length > 0 || p.specialHealthRequirements)
              .map((p) => (
                <div key={p._id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                  <p className="font-semibold text-xs text-slate-900">{p.fullName}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {(p.emergencyContacts || []).map((num) => (
                      <a key={num} href={`tel:${num}`} className="px-2 py-0.5 rounded-lg bg-red-50 text-red-700 text-[11px] font-semibold inline-flex items-center gap-1">
                        <Phone className="w-3 h-3" /> {num}
                      </a>
                    ))}
                  </div>
                  {p.specialHealthRequirements && (
                    <p className="text-[11px] text-rose-700 flex items-center gap-1">
                      <HeartPulse className="w-3 h-3 shrink-0" /> {p.specialHealthRequirements}
                    </p>
                  )}
                </div>
              ))}
          </div>
        </section>
      )}
    </div>
  );
}
