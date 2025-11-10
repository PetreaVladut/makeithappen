import { Routes, Route } from "react-router-dom";
import Home from "./Pages/LandingPage/Home.jsx";
import Register from "./Pages/Auth/Sign-up/SignUp.jsx";
import Login from "./Pages/Auth/Sign-in/SignInSide.jsx";
import Dashboard from "./Pages/Dashboard/Dashboard.jsx";
import PrivacyPolicy from "./Pages/LandingPage/components/PrivacyPolicy.jsx";
import TermsOfUse from "./Pages/LandingPage/components/TermsOfUse.jsx";
import RegistrationSuccess from "./Pages/Auth/Sign-up/Success.jsx";
import PrivateRoute from "./Pages/Auth/Utilities/PrivateRoute.jsx";
import Accessibility from "./Pages/LandingPage/components/Accessibility.jsx";
import AdminDashboard from "./Pages/Dashboard/components/AdminDashboard/AdminDashboard.jsx";
import MicrosoftRedirectHandler from "./Pages/Auth/MicrosoftRedirectHandler.jsx";
import JoinRedirectHandler from "./Pages/Dashboard/components/Team/JoinRedirectHandler.jsx";

const AppRoutes = () => (
    <Routes>
        {/* Public Routes */}
        <Route path="/" element={<Home />} />
        <Route path="/register" element={<Register />} />
        <Route path="/signup" element={<Register />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signin" element={<Login />} />
        <Route path="/registration-success" element={<RegistrationSuccess />} />
        <Route path="/redirect" element={<MicrosoftRedirectHandler />} />
        <Route path="/accessibility" element={<Accessibility />} />
        <Route path="/terms" element={<TermsOfUse />} />
        <Route path="/privacy" element={<PrivacyPolicy />} />

        {/* Private Routes */}
        <Route path="/dashboard" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
        <Route path="/dashboard/admin" element={<PrivateRoute><AdminDashboard /></PrivateRoute>} />
        <Route path="/applied-projects" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
        <Route path="/accepted-projects" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
        <Route path="/rejected-projects" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
        <Route path="/new-projects" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
        <Route path="/my-ideas" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
        <Route path="/profile" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
        <Route path="/team" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
            <Route path="/team/join/:code" element={<PrivateRoute><JoinRedirectHandler /></PrivateRoute>} />
    </Routes>
);

export default AppRoutes;
