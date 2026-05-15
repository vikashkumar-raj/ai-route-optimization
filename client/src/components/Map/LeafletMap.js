import React, { useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix for default marker icons in Leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require('leaflet/dist/images/marker-icon-2x.png'),
  iconUrl: require('leaflet/dist/images/marker-icon.png'),
  shadowUrl: require('leaflet/dist/images/marker-shadow.png'),
});

// Custom markers
const createCustomIcon = (color, number = null) => {
  const html = `
    <div style="
      background-color: ${color};
      width: 30px;
      height: 30px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      border: 2px solid white;
      box-shadow: 0 2px 5px rgba(0,0,0,0.3);
      font-weight: bold;
      color: white;
    ">
      ${number || ''}
    </div>
  `;
  
  return L.divIcon({
    html: html,
    className: 'custom-marker',
    iconSize: [30, 30],
    iconAnchor: [15, 15]
  });
};

// Component to fit bounds
const FitBounds = ({ points }) => {
  const map = useMap();
  
  useEffect(() => {
    if (points && points.length > 0) {
      const bounds = L.latLngBounds(points);
      map.fitBounds(bounds, { padding: [50, 50] });
    }
  }, [map, points]);
  
  return null;
};

const LeafletMap = ({ route, source, destination, alternatives }) => {
  const defaultCenter = [20.5937, 78.9629]; // Center of India
  const defaultZoom = 5;
  
  const getRouteColor = (routeType) => {
    if (routeType === 'optimal') return '#00ff88';
    if (routeType === 'alternative1') return '#ffa500';
    if (routeType === 'alternative2') return '#ff006e';
    return '#00d4ff';
  };
  
  const getRouteWeight = (routeType) => {
    return routeType === 'optimal' ? 4 : 2;
  };
  
  return (
    <MapContainer
      center={defaultCenter}
      zoom={defaultZoom}
      style={{ height: '100%', width: '100%', borderRadius: '12px' }}
      zoomControl={true}
    >
      <TileLayer
        url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
        subdomains='abcd'
        maxZoom={19}
      />
      
      {/* Source Marker */}
      {source && (
        <Marker 
          position={[source.lat, source.lng]} 
          icon={createCustomIcon('#00ff88', 'S')}
        >
          <Popup>
            <strong>Source</strong><br />
            {source.name}, {source.state}
          </Popup>
        </Marker>
      )}
      
      {/* Destination Marker */}
      {destination && (
        <Marker 
          position={[destination.lat, destination.lng]} 
          icon={createCustomIcon('#ff006e', 'D')}
        >
          <Popup>
            <strong>Destination</strong><br />
            {destination.name}, {destination.state}
          </Popup>
        </Marker>
      )}
      
      {/* Optimal Route */}
      {route && route.route_points && (
        <Polyline
          positions={route.route_points}
          color={getRouteColor('optimal')}
          weight={getRouteWeight('optimal')}
          opacity={0.8}
          dashArray="10, 5"
        >
          <Popup>
            <strong>Optimal Route</strong><br />
            Distance: {route.distance_km} km<br />
            Time: {route.total_time_minutes} min<br />
            Traffic: +{route.traffic_delay_minutes} min
          </Popup>
        </Polyline>
      )}
      
      {/* Alternative Routes */}
      {alternatives && alternatives.map((alt, idx) => (
        alt.route_points && (
          <Polyline
            key={idx}
            positions={alt.route_points}
            color={alt.color || (idx === 0 ? '#ffa500' : '#ff006e')}
            weight={2}
            opacity={0.5}
          >
            <Popup>
              <strong>{alt.name}</strong><br />
              Distance: {alt.distance_km} km<br />
              Time: {alt.total_time_minutes} min
            </Popup>
          </Polyline>
        )
      ))}
      
      <FitBounds points={route ? route.route_points : []} />
    </MapContainer>
  );
};

export default LeafletMap;