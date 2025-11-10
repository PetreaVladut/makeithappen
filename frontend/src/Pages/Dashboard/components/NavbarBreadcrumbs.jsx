import React from 'react';
import { Breadcrumbs, Link, Typography } from '@mui/material';
import { useNavigate } from 'react-router-dom';

export default function NavbarBreadcrumbs({ title }) {
  const navigate = useNavigate();

  return (
      <Breadcrumbs aria-label="breadcrumb" sx={{ px: 3, py: 1 }}>
        <Link
            underline="hover"
            color="inherit"
            onClick={() => navigate('/dashboard')}
            sx={{ cursor: 'pointer' }}
        >
          Dashboard
        </Link>
        <Typography color="text.primary">{title}</Typography>
      </Breadcrumbs>
  );
}
