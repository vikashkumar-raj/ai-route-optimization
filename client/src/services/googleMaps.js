import { Loader } from '@googlemaps/js-api-loader';

import { geocodeAddressApi } from './api';

const GOOGLE_MAPS_API_KEY = process.env.REACT_APP_GOOGLE_MAPS_API_KEY?.trim();
const PLACEHOLDER_KEYS = new Set([
  '',
  'YOUR_API_KEY',
  'YOUR_GOOGLE_MAPS_API_KEY',
  'YOUR_GOOGLE_MAPS_API_KEY_HERE',
  'YOUR_GOOGLE_MAPS_BROWSER_API_KEY',
]);

let mapLoader;
let mapsPromise;

export const isGoogleMapsConfigured = () =>
  Boolean(GOOGLE_MAPS_API_KEY) && !PLACEHOLDER_KEYS.has(GOOGLE_MAPS_API_KEY);

export const initGoogleMapsLoader = () => {
  if (!isGoogleMapsConfigured()) {
    throw new Error('Google Maps browser API key is missing in client/.env');
  }

  if (!mapLoader) {
    mapLoader = new Loader({
      apiKey: GOOGLE_MAPS_API_KEY,
      version: 'weekly',
      libraries: ['places', 'geometry'],
    });
  }

  return mapLoader;
};

export const loadGoogleMaps = async () => {
  if (window.google?.maps) {
    return window.google;
  }

  if (!mapsPromise) {
    mapsPromise = initGoogleMapsLoader()
      .load()
      .catch((error) => {
        mapsPromise = null;
        throw error;
      });
  }

  return mapsPromise;
};

export const geocodeAddress = async (address) => {
  const normalizedAddress = address?.trim();
  if (!normalizedAddress) {
    throw new Error('Please enter an address.');
  }

  try {
    await loadGoogleMaps();

    const geocoder = new window.google.maps.Geocoder();
    const response = await geocoder.geocode({ address: normalizedAddress });

    if (!response.results?.length) {
      throw new Error(`No results found for "${normalizedAddress}".`);
    }

    const topResult = response.results[0];
    const location = topResult.geometry.location;

    return {
      address: normalizedAddress,
      formatted_address: topResult.formatted_address,
      lat: location.lat(),
      lng: location.lng(),
      source: 'google_maps_browser',
    };
  } catch (error) {
    return geocodeAddressApi(normalizedAddress);
  }
};

export const reverseGeocode = async (lat, lng) => {
  await loadGoogleMaps();
  const geocoder = new window.google.maps.Geocoder();
  const response = await geocoder.geocode({ location: { lat, lng } });

  if (!response.results?.length) {
    throw new Error('Failed to resolve the current location.');
  }

  return response.results[0].formatted_address;
};
