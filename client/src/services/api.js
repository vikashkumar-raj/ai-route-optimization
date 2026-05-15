import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000';

console.log('API Base URL:', API_BASE_URL);

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json'
  }
});

export const getLocations = async () => {
  try {
    const response = await api.get('/api/locations');
    return response.data.locations;
  } catch (error) {
    console.error('Error fetching locations:', error);
    throw new Error('Failed to load locations');
  }
};

export const calculateRoute = async (sourceId, destinationId, preference = 'fastest') => {
  try {
    console.log(`Calculating route from ${sourceId} to ${destinationId} with preference: ${preference}`);
    
    const response = await api.post('/api/route', {
      source_id: sourceId,
      destination_id: destinationId,
      preference: preference
    });
    
    return response.data;
  } catch (error) {
    console.error('Route calculation error:', error);
    if (error.response) {
      throw new Error(error.response.data.detail || 'Server error occurred');
    } else if (error.request) {
      throw new Error('Cannot connect to backend. Please ensure the server is running on port 8000');
    } else {
      throw new Error('Failed to calculate route. Please try again.');
    }
  }
};

export const getHealth = async () => {
  try {
    const response = await api.get('/health');
    console.log('Health check:', response.data);
    return response.data;
  } catch (error) {
    console.error('Health check failed:', error);
    return null;
  }
};

export default api;