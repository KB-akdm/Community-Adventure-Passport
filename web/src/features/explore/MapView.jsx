/** MapView.jsx - Leaflet map with category-colored markers (OpenStreetMap tiles; online only). */
import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet';
import { Link } from 'react-router-dom';
import { categoryById } from '../../data/categories';

export default function MapView({ places, visitedIds }) {
  const located = places.filter((p) => p.lat != null && p.lng != null);
  if (!located.length) return <p>No map coordinates for these places.</p>;
  const center = [located[0].lat, located[0].lng];
  return (
    <div className="map" role="region" aria-label="Map of places">
      <MapContainer center={center} zoom={12} style={{ height: '420px', borderRadius: '12px' }}>
        <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" />
        {located.map((p) => (
          <CircleMarker
            key={p.id}
            center={[p.lat, p.lng]}
            radius={10}
            pathOptions={{ color: categoryById[p.category].color, fillOpacity: visitedIds.has(p.id) ? 0.9 : 0.35 }}
          >
            <Popup>
              <strong>{p.name}</strong>
              <br />
              <Link to={`/place/${p.id}`}>Open details</Link>
            </Popup>
          </CircleMarker>
        ))}
      </MapContainer>
    </div>
  );
}
