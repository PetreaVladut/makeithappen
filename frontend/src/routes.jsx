import { Routes, Route } from "react-router-dom";
import Home from "./Pages/LandingPage/Home.jsx";
import Register from "./Pages/Auth/Sign-up/SignUp.jsx";
import Login from "./Pages/Auth/Sign-in/SignInSide.jsx";
import Dashboard from "./Pages/Dashboard/Dashboard.jsx";
import TermsOfUse from "./Pages/LandingPage/components/TermsOfUse.jsx";
import RegistrationSuccess from "./Pages/Auth/Sign-up/Success.jsx";
import PrivateRoute from "./Pages/Auth/Utilities/PrivateRoute.jsx";
import AdminDashboard from "./Pages/Dashboard/components/AdminDashboard/AdminDashboard.jsx";
import MicrosoftRedirectHandler from "./Pages/Auth/MicrosoftRedirectHandler.jsx";
import JoinRedirectHandler from "./Pages/Dashboard/components/Team/JoinRedirectHandler.jsx";
import { NotificationProvider } from "./Pages/Dashboard/components/NotificationContext.jsx";
import NotFound from "./Pages/NotFound.jsx";
import EuvtDev from "./Pages/EuvtDev.jsx";
import FormAccessPage from "./Pages/FormAccess/FormAccessPage.jsx";

const AppRoutes = () => (
  <Routes>
    {/* Public Routes */}
    <Route path="/" element={<Home />} />
    <Route path="/euvtdev" element={<EuvtDev />} />
    <Route path="/register" element={<Register />} />
    <Route path="/signup" element={<Register />} />
    <Route path="/login" element={<Login />} />
    <Route path="/signin" element={<Login />} />
    <Route path="/registration-success" element={<RegistrationSuccess />} />
    <Route path="/redirect" element={<MicrosoftRedirectHandler />} />
    <Route path="/terms" element={<TermsOfUse />} />
    <Route path="/forms/access/:token" element={<FormAccessPage />} />

    {/* Private Routes — Wrapped with NotificationProvider */}
    <Route
      path="/dashboard"
      element={
        <PrivateRoute>
          <NotificationProvider>
            <Dashboard />
          </NotificationProvider>
        </PrivateRoute>
      }
    />
    <Route
      path="/dashboard/admin"
      element={
        <PrivateRoute>
          <NotificationProvider>
            <AdminDashboard />
          </NotificationProvider>
        </PrivateRoute>
      }
    />
    <Route
      path="/applied-projects"
      element={
        <PrivateRoute>
          <NotificationProvider>
            <Dashboard />
          </NotificationProvider>
        </PrivateRoute>
      }
    />
    <Route
      path="/accepted-projects"
      element={
        <PrivateRoute>
          <NotificationProvider>
            <Dashboard />
          </NotificationProvider>
        </PrivateRoute>
      }
    />
    <Route
      path="/rejected-projects"
      element={
        <PrivateRoute>
          <NotificationProvider>
            <Dashboard />
          </NotificationProvider>
        </PrivateRoute>
      }
    />
    <Route
      path="/new-projects"
      element={
        <PrivateRoute>
          <NotificationProvider>
            <Dashboard />
          </NotificationProvider>
        </PrivateRoute>
      }
    />
    <Route
      path="/action-center"
      element={
        <PrivateRoute>
          <NotificationProvider>
            <Dashboard />
          </NotificationProvider>
        </PrivateRoute>
      }
    />
    <Route
      path="/my-ideas"
      element={
        <PrivateRoute>
          <NotificationProvider>
            <Dashboard />
          </NotificationProvider>
        </PrivateRoute>
      }
    />
    <Route
      path="/my-calls"
      element={
        <PrivateRoute>
          <NotificationProvider>
            <Dashboard />
          </NotificationProvider>
        </PrivateRoute>
      }
    />
    <Route
      path="/registrations"
      element={
        <PrivateRoute>
          <NotificationProvider>
            <Dashboard />
          </NotificationProvider>
        </PrivateRoute>
      }
    />
    <Route
      path="/profile"
      element={
        <PrivateRoute>
          <NotificationProvider>
            <Dashboard />
          </NotificationProvider>
        </PrivateRoute>
      }
    />
    <Route
      path="/team"
      element={
        <PrivateRoute>
          <NotificationProvider>
            <Dashboard />
          </NotificationProvider>
        </PrivateRoute>
      }
    />
    <Route
      path="/team/join/:code"
      element={
        <PrivateRoute>
          <NotificationProvider>
            <JoinRedirectHandler />
          </NotificationProvider>
        </PrivateRoute>
      }
    />
    <Route
      path="/uvt-projects"
      element={
        <PrivateRoute>
          <NotificationProvider>
            <Dashboard />
          </NotificationProvider>
        </PrivateRoute>
      }
    />
    <Route
      path="/uvt-projects/category/:categorySlug"
      element={
        <PrivateRoute>
          <NotificationProvider>
            <Dashboard />
          </NotificationProvider>
        </PrivateRoute>
      }
    />

    {/* Catch-all route for 404 - Must be last */}
    <Route path="*" element={<NotFound />} />
  </Routes>
);

export default AppRoutes;
