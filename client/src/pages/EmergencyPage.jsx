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
  const { participant, isOnline, refreshSyncTime } = useAuth();
  const [contacts, setContacts] = useState([]);
  const [mapCenter, setMapCenter] = useState(null);
  const [mapLayer, setMapLayer] = useState('street'); // street by default per requirements

  useEffect(() => {
    async function load() {
      try {
        if (isOnline) {
          const { data } = await api.get('/emergency');
          setContacts(data);
          await cacheCollection('emergencyContacts', data);
          await refreshSyncTime();
        } else {
          setContacts(await retreatDb.emergencyContacts.toArray());
        }
      } catch {
        setContacts(await retreatDb.emergencyContacts.toArray());
      }
    }
    load();
  }, [isOnline]);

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
      <div className="p-5 rounded-2xl bg-red-600 text-white shadow-lg">
        <div className="flex items-center gap-2">
          <ShieldAlert className="w-6 h-6" />
          <h2 className="text-xl font-bold">Emergency Center</h2>
        </div>
        <p className="text-xs text-red-100 mt-1">
          Verified local emergency facilities • Accessible offline &amp; without login.
        </p>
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
        <div className="p-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="font-bold text-slate-900 text-sm">Nearby Emergency Facilities</h3>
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
    </div>
  );
}
