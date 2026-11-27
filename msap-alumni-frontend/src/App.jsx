import React, { Suspense, useEffect } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import HomePage from './pages/HomePage';
import ErrorBoundary from './components/ErrorBoundary';
import SessionInactivityManager from './components/SessionInactivityManager';

// Lazy-load non-homepage routes for optimal initial bundle size and sub-second load times
const NewsPage = React.lazy(() => import('./pages/NewsPage'));
const NewsDetailPage = React.lazy(() => import('./pages/NewsDetailPage'));
const AboutPage = React.lazy(() => import('./pages/AboutPage'));
const RegisterPage = React.lazy(() => import('./pages/RegisterPage'));
const AdminLoginPage = React.lazy(() => import('./pages/AdminLoginPage'));
const AdminDashboardPage = React.lazy(() => import('./pages/AdminDashboardPage'));
const AlumniLoginPage = React.lazy(() => import('./pages/AlumniLoginPage'));
const GalleryPage = React.lazy(() => import('./pages/GalleryPage'));
const ContactPage = React.lazy(() => import('./pages/ContactPage'));
const MembershipPage = React.lazy(() => import('./pages/MembershipPage'));
const ProfilePage = React.lazy(() => import('./pages/ProfilePage'));

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function PageLoader() {
  return (
    <div className="flex-1 flex items-center justify-center min-h-[50vh] py-20">
      <div className="flex flex-col items-center gap-3">
        <div className="w-9 h-9 border-3 border-lavender/30 border-t-lavender rounded-full animate-spin" />
        <span className="text-xs uppercase tracking-widest font-semibold text-muted">
          Loading MSAP Alumni...
        </span>
      </div>
    </div>
  );
}

export default function App() {
  const { pathname } = useLocation();
  const isAdminRoute = pathname.startsWith('/admin');

  if (isAdminRoute) {
    return (
      <ErrorBoundary>
        <ScrollToTop />
        <SessionInactivityManager />
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/admin/login" element={<AdminLoginPage />} />
            <Route path="/admin/*" element={<AdminDashboardPage />} />
            <Route path="/admin" element={<AdminDashboardPage />} />
          </Routes>
        </Suspense>
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-parchment text-stone font-sans flex flex-col">
        <ScrollToTop />
        <SessionInactivityManager />
        <Navbar />
        <main className="flex-1 flex flex-col">
          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/news" element={<NewsPage />} />
              <Route path="/news/:slug" element={<NewsDetailPage />} />
              <Route path="/stories" element={<Navigate to="/news" replace />} />
              <Route path="/stories/:storyId" element={<Navigate to="/news" replace />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/membership" element={<MembershipPage />} />
              <Route path="/join" element={<Navigate to="/membership" replace />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/login" element={<AlumniLoginPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/gallery" element={<GalleryPage />} />
            </Routes>
          </Suspense>
        </main>
        <Footer />
      </div>
    </ErrorBoundary>
  );
}
