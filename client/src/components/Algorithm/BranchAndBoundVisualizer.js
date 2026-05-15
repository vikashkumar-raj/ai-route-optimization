import React from 'react';
import { Box, Typography, Grid } from '@mui/material';

const BranchAndBoundVisualizer = ({ exploredPaths, prunedPaths, optimalPath }) => {
  return (
    <Box>
      <Grid container spacing={2}>
        <Grid item xs={4}>
          <Box textAlign="center">
            <Typography variant="h4" sx={{ color: '#00d4ff' }}>
              {exploredPaths?.length || 0}
            </Typography>
            <Typography variant="caption">Paths Explored</Typography>
          </Box>
        </Grid>
        <Grid item xs={4}>
          <Box textAlign="center">
            <Typography variant="h4" sx={{ color: '#ff006e' }}>
              {prunedPaths?.length || 0}
            </Typography>
            <Typography variant="caption">Paths Pruned</Typography>
          </Box>
        </Grid>
        <Grid item xs={4}>
          <Box textAlign="center">
            <Typography variant="h4" sx={{ color: '#00ff88' }}>
              {optimalPath?.length || 0}
            </Typography>
            <Typography variant="caption">Route Segments</Typography>
          </Box>
        </Grid>
      </Grid>
      
      <Box mt={2} className="glass" p={2}>
        <Typography variant="caption" sx={{ color: '#00d4ff' }}>
          How Branch & Bound Works:
        </Typography>
        <Typography variant="caption" display="block" sx={{ mt: 1, color: 'rgba(255,255,255,0.7)' }}>
          1. Start with initial route (nearest neighbor)<br/>
          2. Systematically explore possible routes<br/>
          3. Calculate lower bound for each partial route<br/>
          4. Prune branches that cannot beat best solution<br/>
          5. Continue until optimal route found
        </Typography>
      </Box>
    </Box>
  );
};

export default BranchAndBoundVisualizer;
