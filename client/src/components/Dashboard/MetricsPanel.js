import React from 'react';
import { Box, Typography, Grid, LinearProgress } from '@mui/material';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import SpeedIcon from '@mui/icons-material/Speed';
import AttachMoneyIcon from '@mui/icons-material/AttachMoney';
import AccountTreeIcon from '@mui/icons-material/AccountTree';

const MetricCard = ({ title, value, icon, color }) => (
  <Box className="glass" p={2} textAlign="center">
    <Box display="flex" justifyContent="space-between" alignItems="center" mb={1}>
      <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)' }}>
        {title}
      </Typography>
      <Box sx={{ color: color }}>{icon}</Box>
    </Box>
    <Typography variant="h5" fontWeight={700} sx={{ color: color }}>
      {value}
    </Typography>
  </Box>
);

const MetricsPanel = ({ data }) => {
  const metrics = [
    {
      title: 'Total Distance',
      value: `${data.total_distance.toFixed(1)} km`,
      icon: <TrendingUpIcon />,
      color: '#00d4ff'
    },
    {
      title: 'Total Time',
      value: `${data.total_duration.toFixed(0)} min`,
      icon: <SpeedIcon />,
      color: '#00ff88'
    },
    {
      title: 'Total Cost',
      value: `$${data.total_cost.toFixed(2)}`,
      icon: <AttachMoneyIcon />,
      color: '#ff006e'
    },
    {
      title: 'Nodes Explored',
      value: data.nodes_explored,
      icon: <AccountTreeIcon />,
      color: '#ffa500'
    }
  ];

  const pruningRate = (data.pruned_branches / (data.nodes_explored + data.pruned_branches)) * 100;

  return (
    <Box>
      <Typography variant="subtitle2" gutterBottom sx={{ color: '#00d4ff', mb: 2 }}>
        📊 Optimization Metrics
      </Typography>
      
      <Grid container spacing={1.5}>
        {metrics.map((metric, idx) => (
          <Grid item xs={6} key={idx}>
            <MetricCard {...metric} />
          </Grid>
        ))}
      </Grid>
      
      <Box mt={2} className="glass" p={2}>
        <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)' }}>
          Algorithm Efficiency
        </Typography>
        <Box display="flex" alignItems="center" gap={2} mt={1}>
          <Typography variant="body2" fontWeight={600}>
            {pruningRate.toFixed(1)}% Pruned
          </Typography>
          <LinearProgress 
            variant="determinate" 
            value={pruningRate}
            sx={{ 
              flex: 1,
              height: 8,
              borderRadius: 4,
              backgroundColor: 'rgba(255,255,255,0.1)',
              '& .MuiLinearProgress-bar': {
                backgroundColor: '#00d4ff'
              }
            }}
          />
        </Box>
        <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)' }}>
          Pruned: {data.pruned_branches} | Confidence: {(data.confidence_score * 100).toFixed(1)}%
        </Typography>
      </Box>
      
      <Box mt={2} className="glass" p={2}>
        <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)' }}>
          Execution Time
        </Typography>
        <Typography variant="h6" fontWeight={600} sx={{ color: '#00d4ff' }}>
          {data.execution_time.toFixed(3)} seconds
        </Typography>
      </Box>
    </Box>
  );
};

export default MetricsPanel;