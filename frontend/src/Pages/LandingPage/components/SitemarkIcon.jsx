import * as React from 'react';
import { Box } from '@mui/material';
import sigla from '../../../Assets/logo.png'; // adjust path if needed

export default function SitemarkIcon() {
  return (
      <Box
          component="img"
          src={sigla}
          alt="Make it happen logo"
          sx={{
            height: { xs: 20, sm: 24 }, // 👈 smaller than before
            width: 'auto',
            objectFit: 'contain',
            transition: 'transform 0.3s ease',
            '&:hover': {
              transform: 'scale(1.05)',
            },
          }}
      />
  );
}
