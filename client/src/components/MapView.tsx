import { MapContainer, Marker, TileLayer, Popup, Polyline, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { useEffect } from 'react';

const defaultIcon = L.icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

L.Marker.prototype.options.icon = defaultIcon;

type DevicePoint = {
  id: string;
  deviceId: string;
  ownerName: string;
  batteryStatus: number;
  locationLat: number;
  locationLng: number;
  availability: string;
  lastLoraUpdate: string;
  distance: number;
  hasLora: boolean;
};

type MapViewProps = {
  location: { lat: number; lng: number };
  onLocationChange: (lat: number, lng: number) => void;
  devices: DevicePoint[];
  routeWaypoints: Array<{ lat: number; lng: number }>;
};

function ClickHandler({ onLocationChange }: { onLocationChange: (lat: number, lng: number) => void }) {
  useMapEvents({
    click: (event) => onLocationChange(event.latlng.lat, event.latlng.lng),
  });
  return null;
}

export default function MapView({ location, onLocationChange, devices, routeWaypoints }: MapViewProps) {
  useEffect(() => {
    import('leaflet/dist/leaflet.css');
  }, []);

  return (
    <div className="h-[420px] w-full overflow-hidden rounded-2xl border border-slate-200">
      <MapContainer center={[location.lat, location.lng]} zoom={14} style={{ height: '100%', width: '100%' }}>
        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="&copy; OpenStreetMap contributors" />
        <ClickHandler onLocationChange={onLocationChange} />
        <Marker position={[location.lat, location.lng]}>
          <Popup>מיקום אירוע סימולציה</Popup>
        </Marker>
        {devices.map((device) => (
          <Marker key={device.id} position={[device.locationLat, device.locationLng]}>
            <Popup>
              <div className="text-right">
                <strong>{device.deviceId}</strong>
                <div>{device.ownerName}</div>
                <div>מצבר: {device.batteryStatus}%</div>
                <div>מרחק: {device.distance.toFixed(2)} ק"מ</div>
              </div>
            </Popup>
          </Marker>
        ))}
        {routeWaypoints.length > 1 && <Polyline positions={routeWaypoints} color="#4f46e5" weight={4} />}
      </MapContainer>
    </div>
  );
}
