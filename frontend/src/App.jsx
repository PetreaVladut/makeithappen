import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import AppRoutes from './routes';
import { AuthProvider } from './Pages/Auth/AuthContext.jsx';
import { useSilentRefresh } from './Pages/Auth/Utilities/useSilentRefresh';
import RedirectUVT from "./Pages/Auth/Sign-in/RedirectUVT.jsx";
import MicrosoftRedirectHandler from "./Pages/Auth/MicrosoftRedirectHandler.jsx";
import CookieConsentBanner from './components/CookieConsentBanner.jsx';

const App = () => {
    useSilentRefresh(); // ✅ Run it globally

    return (
        <AuthProvider>
            <Router>
                <Routes>
                    <Route path="/*" element={<AppRoutes />} />
                    <Route path="/redirect-uvt" element={<RedirectUVT />} />
                    <Route path="/redirect" element={<MicrosoftRedirectHandler />} />
                </Routes>
                <CookieConsentBanner />
            </Router>
        </AuthProvider>
    );
};

export default App;
