import React, { useEffect, useRef, useState } from 'react';
import { Box, CircularProgress, Typography } from '@mui/material';

import { isGoogleMapsConfigured, loadGoogleMaps } from '../../services/googleMaps';

const mapContainerStyle = {
  width: '100%',
  height: '100%',
  borderRadius: '12px',
};

const GoogleMap = ({ locations, optimizationResult, center }) => {
  const [mapLoaded, setMapLoaded] = useState(false);
  const [mapError, setMapError] = useState('');
  const mapElementRef = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef([]);
  const directionsRendererRef = useRef(null);

  useEffect(() => {
    let mounted = true;

    if (!isGoogleMapsConfigured()) {
      setMapError('Add a valid browser Google Maps API key in client/.env to render the map.');
      return undefined;
    }

    loadGoogleMaps()
      .then(() => {
        if (mounted) {
          setMapLoaded(true);
          setMapError('');
        }
      })
      .catch(() => {
        if (mounted) {
          setMapError('Google Maps failed to load. Check the browser API key and enabled APIs.');
        }
      });

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!mapLoaded || !window.google || mapRef.current || !mapElementRef.current) {
      return;
    }

    mapRef.current = new window.google.maps.Map(mapElementRef.current, {
      center: { lat: center.lat, lng: center.lng },
      zoom: 12,
      styles: [
        {
          featureType: 'all',
          elementType: 'labels.text.fill',
          stylers: [{ color: '#ffffff' }],
        },
        {
          featureType: 'road',
          elementType: 'geometry',
          stylers: [{ color: '#2c2c2c' }],
        },
        {
          featureType: 'water',
          elementType: 'geometry',
          stylers: [{ color: '#1a1a2e' }],
        },
      ],
    });
  }, [mapLoaded, center]);

  useEffect(() => {
    if (!mapRef.current || !window.google) {
      return;
    }

    markersRef.current.forEach((marker) => marker.setMap(null));
    markersRef.current = [];

    locations.forEach((location, index) => {
      const marker = new window.google.maps.Marker({
        position: { lat: location.lat, lng: location.lng },
        map: mapRef.current,
        label: {
          text: `${index + 1}`,
          color: 'white',
          fontWeight: 'bold',
        },
        icon: {
          url: `https://maps.google.com/mapfiles/ms/icons/${
            index === 0 ? 'green' : index === locations.length - 1 ? 'red' : 'blue'
          }-dot.png`,
        },
      });

      markersRef.current.push(marker);
    });

    if (locations.length > 0) {
      const bounds = new window.google.maps.LatLngBounds();
      locations.forEach((location) => {
        bounds.extend({ lat: location.lat, lng: location.lng });
      });
      mapRef.current.fitBounds(bounds);
    } else {
      mapRef.current.setCenter(center);
      mapRef.current.setZoom(12);
    }
  }, [locations, center, mapLoaded]);

  useEffect(() => {
    if (!mapRef.current || !window.google || !optimizationResult || locations.length < 2) {
      return;
    }

    if (directionsRendererRef.current) {
      directionsRendererRef.current.setMap(null);
    }

    const routeOrder = optimizationResult.optimal_route.map((segment) => segment.from_index);
    const orderedStops = routeOrder.map((index) => locations[index]).filter(Boolean);

    if (orderedStops.length < 2) {
      return;
    }

    const directionsService = new window.google.maps.DirectionsService();
    const waypoints = orderedStops.slice(1, -1).map((stop) => ({
      location: { lat: stop.lat, lng: stop.lng },
      stopover: true,
    }));

    directionsService.route(
      {
        origin: { lat: orderedStops[0].lat, lng: orderedStops[0].lng },
        destination: {
          lat: orderedStops[orderedStops.length - 1].lat,
          lng: orderedStops[orderedStops.length - 1].lng,
        },
        waypoints,
        optimizeWaypoints: false,
        travelMode: window.google.maps.TravelMode.DRIVING,
      },
      (result, status) => {
        if (status === 'OK') {
          directionsRendererRef.current = new window.google.maps.DirectionsRenderer({
            map: mapRef.current,
            directions: result,
            suppressMarkers: true,
            polylineOptions: {
              strokeColor: '#00d4ff',
              strokeWeight: 4,
              strokeOpacity: 0.8,
            },
          });
        }
      }
    );
  }, [optimizationResult, locations, mapLoaded]);

  if (mapError) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" height="100%" textAlign="center" px={3}>
        <Typography>{mapError}</Typography>
      </Box>
    );
  }

  if (!mapLoaded) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" height="100%">
        <CircularProgress sx={{ color: '#00d4ff' }} />
        <Typography sx={{ ml: 2 }}>Loading Google Maps...</Typography>
      </Box>
    );
  }

  return (
    <Box position="relative" height="100%">
      <div ref={mapElementRef} style={mapContainerStyle} />
      {locations.length === 0 && (
        <Box
          className="glass"
          sx={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            p: 3,
            textAlign: 'center',
            zIndex: 1000,
          }}
        >
          <Typography variant="body1">Enter addresses to start routing</Typography>
          <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)' }}>
            Add at least 2 locations to see the optimized route
          </Typography>
        </Box>
      )}
    </Box>
  );
};

export default GoogleMap;
