import React, { useState } from 'react';
import { Box, TextField, IconButton, Paper, List, ListItem, ListItemText, CircularProgress } from '@mui/material';
import AddLocationIcon from '@mui/icons-material/AddLocation';
import MyLocationIcon from '@mui/icons-material/MyLocation';
import toast from 'react-hot-toast';

import { geocodeAddress, loadGoogleMaps, reverseGeocode } from '../../services/googleMaps';

const AddressInput = ({ onAddLocation }) => {
  const [address, setAddress] = useState('');
  const [loading, setLoading] = useState(false);
  const [predictions, setPredictions] = useState([]);

  const handleInputChange = async (event) => {
    const value = event.target.value;
    setAddress(value);

    if (value.length <= 2) {
      setPredictions([]);
      return;
    }

    try {
      await loadGoogleMaps();
      if (!window.google?.maps?.places) {
        setPredictions([]);
        return;
      }

      const autocompleteService = new window.google.maps.places.AutocompleteService();
      autocompleteService.getPlacePredictions(
        { input: value, types: ['address'] },
        (nextPredictions, status) => {
          if (status === window.google.maps.places.PlacesServiceStatus.OK) {
            setPredictions(nextPredictions || []);
          } else {
            setPredictions([]);
          }
        }
      );
    } catch (error) {
      setPredictions([]);
    }
  };

  const handleAddAddress = async (selectedAddress = null) => {
    const addressToGeocode = (selectedAddress || address).trim();
    if (!addressToGeocode) {
      toast.error('Please enter an address');
      return;
    }

    setLoading(true);
    try {
      const location = await geocodeAddress(addressToGeocode);
      onAddLocation({
        address: location.formatted_address,
        lat: location.lat,
        lng: location.lng,
      });
      setAddress('');
      setPredictions([]);
      toast.success('Location added');
    } catch (error) {
      toast.error(error.message || 'Failed to find address. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleUseCurrentLocation = async () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation not supported');
      return;
    }

    setLoading(true);
    try {
      await loadGoogleMaps();
    } catch (error) {
      toast.error('Google Maps is not ready. Add a valid browser API key in client/.env.');
      setLoading(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const { latitude, longitude } = position.coords;
          const formattedAddress = await reverseGeocode(latitude, longitude);

          onAddLocation({
            address: formattedAddress,
            lat: latitude,
            lng: longitude,
          });
          setAddress('');
          setPredictions([]);
          toast.success('Current location added');
        } catch (error) {
          toast.error(error.message || 'Failed to get current location');
        } finally {
          setLoading(false);
        }
      },
      () => {
        toast.error('Geolocation permission denied');
        setLoading(false);
      }
    );
  };

  return (
    <Box position="relative">
      <Box display="flex" gap={1}>
        <TextField
          fullWidth
          size="small"
          placeholder="Enter address..."
          value={address}
          onChange={handleInputChange}
          onKeyDown={(event) => event.key === 'Enter' && handleAddAddress()}
          sx={{
            '& .MuiOutlinedInput-root': {
              backgroundColor: 'rgba(255,255,255,0.05)',
              '& fieldset': { borderColor: 'rgba(0,212,255,0.3)' },
            },
          }}
        />
        <IconButton
          onClick={() => handleAddAddress()}
          disabled={loading}
          sx={{ color: '#00d4ff' }}
        >
          {loading ? <CircularProgress size={24} /> : <AddLocationIcon />}
        </IconButton>
        <IconButton
          onClick={handleUseCurrentLocation}
          disabled={loading}
          sx={{ color: '#ff006e' }}
        >
          <MyLocationIcon />
        </IconButton>
      </Box>

      {predictions.length > 0 && (
        <Paper
          className="glass"
          sx={{
            position: 'absolute',
            zIndex: 1000,
            mt: 1,
            maxHeight: 300,
            overflow: 'auto',
            width: '100%',
          }}
        >
          <List dense>
            {predictions.map((prediction) => (
              <ListItem
                key={prediction.place_id}
                onClick={() => handleAddAddress(prediction.description)}
                sx={{
                  cursor: 'pointer',
                  '&:hover': {
                    backgroundColor: 'rgba(0,212,255,0.1)',
                  },
                }}
              >
                <ListItemText
                  primary={prediction.description}
                  primaryTypographyProps={{ variant: 'body2' }}
                />
              </ListItem>
            ))}
          </List>
        </Paper>
      )}
    </Box>
  );
};

export default AddressInput;
