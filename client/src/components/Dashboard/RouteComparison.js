import React from 'react';
import { Box, Typography, Grid, Chip } from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';

const RouteComparison = ({ googleRoute, optimizedRoute }) => {
  if (!optimizedRoute) return null;

  const improvement = {
    distance: null,
    time: null
  };

  if (googleRoute) {
    improvement.distance = ((googleRoute.distance - optimizedRoute.total_distance) / googleRoute.distance) * 100;
    improvement.time = ((googleRoute.duration - optimizedRoute.total_duration) / googleRoute.duration) * 100;
  }

  const isBetter = improvement.distance > 0 || improvement.time > 0;

  return (
    <Box>
      <Grid container spacing={3}>
        <Grid item xs={12} md={6}>
          <Box className="glass" p={2}>
            <Typography variant="subtitle1" fontWeight={600} sx={{ color: '#fff', mb: 2 }}>
              🗺️ Google Maps Route
            </Typography>
            {googleRoute ? (
              <>
                <Box display="flex" justifyContent="space-between" mb={1}>
                  <Typography variant="body2">Distance</Typography>
                  <Typography variant="body2" fontWeight={600}>{googleRoute.distance.toFixed(1)} km</Typography>
                </Box>
                <Box display="flex" justifyContent="space-between" mb={1}>
                  <Typography variant="body2">Duration</Typography>
                  <Typography variant="body2" fontWeight={600}>{googleRoute.duration.toFixed(0)} min</Typography>
                </Box>
              </>
            ) : (
              <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.5)' }}>
                Select a route from the map
              </Typography>
            )}
          </Box>
        </Grid>
        
        <Grid item xs={12} md={6}>
          <Box className="glass" p={2} sx={{ borderColor: '#00d4ff' }}>
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
              <Typography variant="subtitle1" fontWeight={600} sx={{ color: '#00d4ff' }}>
                🤖 AI Optimized Route
              </Typography>
              {isBetter && googleRoute && (
                <Chip 
                  icon={<CheckCircleIcon />}
                  label="Optimized"
                  size="small"
                  sx={{ backgroundColor: '#00d4ff20', color: '#00d4ff' }}
                />
              )}
            </Box>
            <Box display="flex" justifyContent="space-between" mb={1}>
              <Typography variant="body2">Distance</Typography>
              <Typography variant="body2" fontWeight={600} sx={{ color: improvement.distance > 0 ? '#00ff88' : '#fff' }}>
                {optimizedRoute.total_distance.toFixed(1)} km
                {improvement.distance && improvement.distance !== 0 && (
                  <Typography component="span" variant="caption" sx={{ ml: 1 }}>
                    ({improvement.distance > 0 ? '-' : '+'}{Math.abs(improvement.distance).toFixed(1)}%)
                  </Typography>
                )}
              </Typography>
            </Box>
            <Box display="flex" justifyContent="space-between" mb={2}>
              <Typography variant="body2">Duration</Typography>
              <Typography variant="body2" fontWeight={600} sx={{ color: improvement.time > 0 ? '#00ff88' : '#fff' }}>
                {optimizedRoute.total_duration.toFixed(0)} min
                {improvement.time && improvement.time !== 0 && (
                  <Typography component="span" variant="caption" sx={{ ml: 1 }}>
                    ({improvement.time > 0 ? '-' : '+'}{Math.abs(improvement.time).toFixed(1)}%)
                  </Typography>
                )}
              </Typography>
            </Box>
          </Box>
        </Grid>
      </Grid>
    </Box>
  );
};

export default RouteComparison;