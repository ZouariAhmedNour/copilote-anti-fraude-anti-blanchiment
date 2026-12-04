/**
 * Step 6 — Build the actual router
 */
import React from 'react'
import { createBrowserRouter, Navigate } from 'react-router-dom'
import { type IRoute } from '@/types/interfaces/route'
import { GLOBAL_ROUTES } from '@/routes/routes'

import PrivateLayout from '@/layout/PrivateLayout'
import PublicLayout from '@/layout/PublicLayout'
import ProtectedRoute from '@/routes/ProtectedRoute'
import AccessDeniedPage from '@/routes/AccessDeniedPage'

/**
 * Maps IRoute objects into react-router Route objects.
 * Wraps private routes in ProtectedRoute to enforce authentication and role checks.
 */
const renderRoutes = (routes: IRoute[]) =>
  routes.map((route) => ({
    path: route.path,
    element: route.private ? (
      <ProtectedRoute route={route} roles={route.roles} />
    ) : (
      React.createElement(route.element, { name: route.name })
    ),
  }))

export const AppRouter = createBrowserRouter([
  {
    path: '/',
    element: <PrivateLayout />,
    children: [
      {
        index: true,
        element: <Navigate to="/dashboard" replace />,
      },
      ...renderRoutes(GLOBAL_ROUTES.PRIVATE),
    ],
  },
  {
    path: '/',
    element: <PublicLayout />,
    children: renderRoutes(GLOBAL_ROUTES.PUBLIC),
  },
  {
    path: '/access-denied',
    element: <AccessDeniedPage />,
  },
  {
    path: '*',
    element: <Navigate to="/login" replace />,
  },
])