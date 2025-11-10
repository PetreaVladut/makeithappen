import * as React from 'react';
import CssBaseline from '@mui/material/CssBaseline';
import AppTheme from '../../Customization/shared-theme/AppTheme.jsx';
import AppAppBar from './components/AppAppBar.jsx';
import Hero from './components/Hero.jsx';
import ScrollToTopButton from './components/ScrollToTopButton.jsx';

export default function Home(props) {
  return (
    <AppTheme {...props}>
      <CssBaseline enableColorScheme />
      <AppAppBar />
      <Hero />
      <div>

          <ScrollToTopButton />
      </div>
    </AppTheme>
  );
}
