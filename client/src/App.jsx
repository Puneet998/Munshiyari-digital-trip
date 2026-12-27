import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import MainLayout from './layouts/MainLayout';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import DirectoryPage from './pages/DirectoryPage';
import ResponsibilitiesPage from './pages/ResponsibilitiesPage';
import LiveLocationPage from './pages/LiveLocationPage';
import EmergencyPage from './pages/EmergencyPage';
import ItineraryPage from './pages/ItineraryPage';
import ExplorePage from './pages/ExplorePage';

function ProtectedRoute({ children }) {
  const { participant } = useAuth();
  if (!participant) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/emergency" element={<EmergencyPage />} />

          <Route
            path="/"
            element={
              <ProtectedRoute>
                <MainLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<DashboardPage />} />
            <Route path="directory" element={<DirectoryPage />} />
            <Route path="responsibilities" element={<ResponsibilitiesPage />} />
            <Route path="live-location" element={<LiveLocationPage />} />
            <Route path="itinerary" element={<ItineraryPage />} />
            <Route path="explore" element={<ExplorePage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
