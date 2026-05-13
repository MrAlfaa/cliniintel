import { createBrowserRouter, Navigate } from 'react-router-dom'
import { AppLayout } from '../layouts/AppLayout'
import { LoginPage } from '../pages/LoginPage'
import { AnalysisPage } from '../pages/AnalysisPage'
import { ResearchFeedPage } from '../pages/ResearchFeedPage'
import { SignUpPage } from '../pages/SignUpPage'
import { ReportsPage } from '../pages/ReportsPage'
import { SettingsPage } from '../pages/SettingsPage'
import { VerifiedSourcesPage } from '../pages/VerifiedSourcesPage'
import { HomeRedirect, ProtectedRoute, PublicOnlyRoute } from '../routes/RouteGuards'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <HomeRedirect />,
  },
  {
    element: <PublicOnlyRoute />,
    children: [
      { path: '/login', element: <LoginPage /> },
      { path: '/signup', element: <SignUpPage /> },
    ],
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { path: '/app/analysis', element: <AnalysisPage /> },
          { path: '/app/feed', element: <ResearchFeedPage /> },
          { path: '/app/sources', element: <VerifiedSourcesPage /> },
          { path: '/app/reports', element: <ReportsPage /> },
          { path: '/app/settings', element: <SettingsPage /> },
          { path: '/dashboard', element: <Navigate to="/app/analysis" replace /> },
          { path: '/research-feed', element: <Navigate to="/app/feed" replace /> },
          { path: '/verified-sources', element: <Navigate to="/app/sources" replace /> },
          { path: '/analysis-reports', element: <Navigate to="/app/reports" replace /> },
          { path: '/settings', element: <Navigate to="/app/settings" replace /> },
        ],
      },
    ],
  },
])
