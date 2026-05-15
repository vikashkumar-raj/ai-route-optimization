import React, { useState, useEffect } from 'react';
import { Container, Grid, Box, Typography, IconButton, Paper, Select, MenuItem, FormControl, InputLabel, Button, Chip, Alert } from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import DirectionsCarIcon from '@mui/icons-material/DirectionsCar';
import SpeedIcon from '@mui/icons-material/Speed';
import AttachMoneyIcon from '@mui/icons-material/AttachMoney';
import TrafficIcon from '@mui/icons-material/Traffic';
import LeafletMap from '../components/Map/LeafletMap';
import { getLocations, calculateRoute } from '../services/api';
import toast from 'react-hot-toast';

const Dashboard = () => {
  const [locations, setLocations] = useState([]);
  const [sourceId, setSourceId] = useState('');
  const [destinationId, setDestinationId] = useState('');
  const [preference, setPreference] = useState('fastest');
  const [route, setRoute] = useState(null);
  const [loading, setLoading] = useState(false);
  const [selectedRoute, setSelectedRoute] = useState(null);

  useEffect(() => {
    loadLocations();
  }, []);

  const loadLocations = async () => {
    try {
      const locs = await getLocations();
      setLocations(locs);
      toast.success(`Loaded ${locs.length} cities`);
    } catch (error) {
      console.error('Error loading locations:', error);
      toast.error('Failed to load locations');
    }
  };

  const handleCalculateRoute = async () => {
    if (!sourceId || !destinationId) {
      toast.error('Please select source and destination');
      return;
    }

    if (sourceId === destinationId) {
      toast.error('Source and destination cannot be the same');
      return;
    }

    setLoading(true);
    try {
      const result = await calculateRoute(sourceId, destinationId, preference);
      setRoute(result);
      
      // Generate route points for alternatives
      const sourceCity = locations.find(l => l.id === sourceId);
      const destCity = locations.find(l => l.id === destinationId);
      
      // Add route points to alternatives for visualization
      if (result.alternatives) {
        result.alternatives.forEach(alt => {
          // Generate different route variations
          alt.route_points = generateAlternativeRoute(sourceCity, destCity, alt.name);
        });
      }
      
      toast.success('Route calculated successfully!');
    } catch (error) {
      console.error('Route calculation error:', error);
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  const generateAlternativeRoute = (source, dest, routeName) => {
    // Generate slightly different route points for alternatives
    const points = [];
    const steps = 20;
    
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      let lat = source.lat + (dest.lat - source.lat) * t;
      let lng = source.lng + (dest.lng - source.lng) * t;
      
      // Add variation based on route name
      if (routeName === 'Scenic Route') {
        lat += Math.sin(t * Math.PI) * 0.5;
        lng += Math.cos(t * Math.PI) * 0.5;
      } else if (routeName === 'Express Route') {
        lat += Math.sin(t * Math.PI * 2) * 0.2;
        lng += Math.cos(t * Math.PI * 2) * 0.2;
      }
      
      points.push([lat, lng]);
    }
    
    return points;
  };

  const getSourceCity = () => {
    return locations.find(l => l.id === sourceId);
  };

  const getDestinationCity = () => {
    return locations.find(l => l.id === destinationId);
  };

  return (
    <Box sx={{ 
      minHeight: '100vh', 
      background: 'linear-gradient(135deg, #0a0a0a 0%, #1a1a2e 100%)'
    }}>
      <div className="grid-bg" />
      
      {/* Header */}
      <Paper elevation={0} sx={{ 
        background: 'rgba(0, 0, 0, 0.7)',
        backdropFilter: 'blur(10px)',
        borderRadius: 0,
        borderBottom: '1px solid rgba(0, 212, 255, 0.2)',
        position: 'sticky',
        top: 0,
        zIndex: 1000
      }}>
        <Container maxWidth="xl">
          <Box py={2} display="flex" justifyContent="space-between" alignItems="center">
            <Box display="flex" alignItems="center" gap={2}>
              <IconButton sx={{ color: '#00d4ff' }}>
                <MenuIcon />
              </IconButton>
              <Box>
                <Typography variant="h5" sx={{ 
                  fontWeight: 700,
                  background: 'linear-gradient(135deg, #00d4ff 0%, #ff006e 100%)',
                  backgroundClip: 'text',
                  WebkitBackgroundClip: 'text',
                  color: 'transparent'
                }}>
                  Offline Route Optimizer
                </Typography>
                <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)' }}>
                  No External APIs • Pure Python & React • 15 Indian Cities
                </Typography>
              </Box>
            </Box>
            
            <Chip 
              label="Offline Mode"
              size="small"
              sx={{ backgroundColor: '#00ff8820', color: '#00ff88' }}
            />
          </Box>
        </Container>
      </Paper>

      <Container maxWidth="xl" sx={{ mt: 3, mb: 3 }}>
        <Grid container spacing={3}>
          {/* Left Panel - Controls */}
          <Grid item xs={12} md={4}>
            <Box className="glass-card" p={3} sx={{ height: 'calc(100vh - 100px)', overflowY: 'auto' }}>
              <Typography variant="h6" gutterBottom sx={{ color: '#00d4ff', fontWeight: 600 }}>
                🚗 Route Configuration
              </Typography>
              
              <FormControl fullWidth sx={{ mt: 2 }}>
                <InputLabel>Source City</InputLabel>
                <Select
                  value={sourceId}
                  onChange={(e) => setSourceId(e.target.value)}
                  label="Source City"
                >
                  {locations.map((loc) => (
                    <MenuItem key={loc.id} value={loc.id}>
                      {loc.name}, {loc.state}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              
              <FormControl fullWidth sx={{ mt: 2 }}>
                <InputLabel>Destination City</InputLabel>
                <Select
                  value={destinationId}
                  onChange={(e) => setDestinationId(e.target.value)}
                  label="Destination City"
                >
                  {locations.map((loc) => (
                    <MenuItem key={loc.id} value={loc.id}>
                      {loc.name}, {loc.state}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              
              <Box mt={3}>
                <Typography variant="subtitle2" gutterBottom sx={{ color: 'rgba(255,255,255,0.7)' }}>
                  Optimization Preference
                </Typography>
                <Box display="flex" gap={1}>
                  {[
                    { value: 'fastest', label: 'Fastest', icon: '⚡', color: '#00d4ff' },
                    { value: 'cheapest', label: 'Cheapest', icon: '💰', color: '#00ff88' },
                    { value: 'fuel_efficient', label: 'Fuel Efficient', icon: '⛽', color: '#ffa500' }
                  ].map((pref) => (
                    <Box
                      key={pref.value}
                      onClick={() => setPreference(pref.value)}
                      sx={{
                        flex: 1,
                        p: 1.5,
                        textAlign: 'center',
                        cursor: 'pointer',
                        borderRadius: 2,
                        background: preference === pref.value 
                          ? `linear-gradient(135deg, ${pref.color}20, transparent)`
                          : 'rgba(255,255,255,0.05)',
                        border: preference === pref.value 
                          ? `1px solid ${pref.color}`
                          : '1px solid rgba(255,255,255,0.1)',
                        transition: 'all 0.3s ease',
                      }}
                    >
                      <Typography variant="h6">{pref.icon}</Typography>
                      <Typography variant="caption">{pref.label}</Typography>
                    </Box>
                  ))}
                </Box>
              </Box>
              
              <Button
                fullWidth
                variant="contained"
                onClick={handleCalculateRoute}
                disabled={loading}
                sx={{
                  mt: 3,
                  background: 'linear-gradient(135deg, #00d4ff, #0099cc)',
                  '&:hover': {
                    transform: 'translateY(-2px)',
                    boxShadow: '0 5px 20px rgba(0,212,255,0.3)'
                  }
                }}
              >
                {loading ? '🔄 Calculating...' : '🎯 Calculate Route'}
              </Button>
              
              {/* Route Details */}
              {route && (
                <Box mt={3}>
                  <Typography variant="subtitle2" gutterBottom sx={{ color: '#00d4ff' }}>
                    📊 Route Details
                  </Typography>
                  
                  <Box className="glass" p={2} mb={2}>
                    <Box display="flex" justifyContent="space-between" mb={1}>
                      <Typography variant="caption">Distance</Typography>
                      <Typography variant="body2" fontWeight={600}>{route.distance_km} km</Typography>
                    </Box>
                    <Box display="flex" justifyContent="space-between" mb={1}>
                      <Typography variant="caption">Base Time</Typography>
                      <Typography variant="body2" fontWeight={600}>{route.duration_minutes} min</Typography>
                    </Box>
                    <Box display="flex" justifyContent="space-between" mb={1}>
                      <Typography variant="caption">Traffic Delay</Typography>
                      <Typography variant="body2" fontWeight={600} sx={{ color: '#ff006e' }}>
                        +{route.traffic_delay_minutes} min
                      </Typography>
                    </Box>
                    <Box display="flex" justifyContent="space-between" mb={1}>
                      <Typography variant="caption">Total Time</Typography>
                      <Typography variant="body2" fontWeight={600}>{route.total_time_minutes} min</Typography>
                    </Box>
                    <Box display="flex" justifyContent="space-between">
                      <Typography variant="caption">Total Cost</Typography>
                      <Typography variant="body2" fontWeight={600}>₹{route.cost}</Typography>
                    </Box>
                  </Box>
                  
                  <Alert severity="info" sx={{ backgroundColor: 'rgba(0,212,255,0.1)', color: '#00d4ff' }}>
                    <Typography variant="caption">
                      Traffic Condition: {route.traffic_condition.toUpperCase()}<br/>
                      Route Type: {route.route_type}
                    </Typography>
                  </Alert>
                </Box>
              )}
            </Box>
          </Grid>
          
          {/* Right Panel - Map */}
          <Grid item xs={12} md={8}>
            <Box className="glass-card" p={2} sx={{ height: 'calc(100vh - 100px)' }}>
              <LeafletMap 
                route={route}
                source={getSourceCity()}
                destination={getDestinationCity()}
                alternatives={route?.alternatives}
              />
            </Box>
          </Grid>
        </Grid>
        
        {/* Alternative Routes Comparison */}
        {route && route.alternatives && (
          <Grid container spacing={3} sx={{ mt: 2 }}>
            <Grid item xs={12}>
              <Box className="glass-card" p={3}>
                <Typography variant="h6" gutterBottom sx={{ color: '#00d4ff' }}>
                  🔄 Route Comparison
                </Typography>
                <Grid container spacing={2}>
                  <Grid item xs={12} md={4}>
                    <Box className="glass" p={2} sx={{ borderLeft: '4px solid #00ff88' }}>
                      <Typography variant="subtitle2" sx={{ color: '#00ff88' }}>Optimal Route</Typography>
                      <Typography variant="body2">Distance: {route.distance_km} km</Typography>
                      <Typography variant="body2">Time: {route.total_time_minutes} min</Typography>
                      <Typography variant="body2">Cost: ₹{route.cost}</Typography>
                    </Box>
                  </Grid>
                  {route.alternatives.map((alt, idx) => (
                    <Grid item xs={12} md={4} key={idx}>
                      <Box className="glass" p={2} sx={{ borderLeft: `4px solid ${alt.color}` }}>
                        <Typography variant="subtitle2" sx={{ color: alt.color }}>{alt.name}</Typography>
                        <Typography variant="body2">Distance: {alt.distance_km} km</Typography>
                        <Typography variant="body2">Time: {alt.total_time_minutes} min</Typography>
                        <Typography variant="body2">Cost: ₹{alt.cost}</Typography>
                      </Box>
                    </Grid>
                  ))}
                </Grid>
              </Box>
            </Grid>
          </Grid>
        )}
      </Container>
    </Box>
  );
};

export default Dashboard;