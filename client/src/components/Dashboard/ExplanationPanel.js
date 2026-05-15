import React from 'react';
import { Box, Typography } from '@mui/material';

const ExplanationPanel = ({ explanation }) => {
  const lines = explanation.split('\n').filter((line) => line.trim());

  return (
    <Box>
      {lines.map((line, index) => {
        const trimmedLine = line.trim();
        const isBullet = trimmedLine.startsWith('-');

        return (
          <Typography
            key={`${trimmedLine}-${index}`}
            variant="body2"
            sx={{
              mt: index > 0 ? 1 : 0,
              ml: isBullet ? 2 : 0,
              color: isBullet ? '#00d4ff' : 'rgba(255,255,255,0.9)',
              lineHeight: 1.8,
            }}
          >
            {trimmedLine}
          </Typography>
        );
      })}
    </Box>
  );
};

export default ExplanationPanel;
