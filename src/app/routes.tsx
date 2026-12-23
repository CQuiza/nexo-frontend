import { createBrowserRouter, Navigate } from 'react-router-dom'
import { AdminLayout } from './layouts/AdminLayout'
import { AppLayout } from './layouts/AppLayout'
import { PublicLayout } from './layouts/PublicLayout'
import { Home } from './pages/Home'
import { NotFound } from './pages/NotFound'
import { PlatformTenantsPage } from '@/features/platform/PlatformTenantsPage'
import { PlatformAuditPage } from '@/features/platform/PlatformAuditPage'
import { LoginPage } from '@/features/auth/LoginPage'
import { PlatformLoginPage } from '@/features/auth/PlatformLoginPage'
import { ForgotPasswordPage } from '@/features/auth/ForgotPasswordPage'
import { PasswordResetPage } from '@/features/auth/PasswordResetPage'
import { InvitationAcceptPage } from '@/features/auth/InvitationAcceptPage'
import {
  RequirePermission,
  RequirePlatformAuth,
  RequireTenantAuth,
} from '@/features/auth/guards'
import { AccessDeniedPage } from '@/features/settings/AccessDeniedPage'
import { DependenciesPage } from '@/features/settings/DependenciesPage'
import { RolesPage } from '@/features/settings/RolesPage'
import { ConnectorsPage } from '@/features/settings/connectors/ConnectorsPage'
import { CatalogPage } from '@/features/catalog/CatalogPage'
import { DatasetCreatePage } from '@/features/catalog/DatasetCreatePage'
import { DatasetDetailPage } from '@/features/catalog/DatasetDetailPage'
import { SchemaBuilderPage } from '@/features/catalog/SchemaBuilderPage'
import { RecordsPage } from '@/features/records/RecordsPage'
import { IngestionWizardPage } from '@/features/ingestion/IngestionWizardPage'
import { IngestionOverviewPage } from '@/features/ingestion/IngestionOverviewPage'
import { GovernanceListPage } from '@/features/governance/GovernanceListPage'
import { GovernanceDetailPage } from '@/features/governance/GovernanceDetailPage'
import { AnalyticsListPage } from '@/features/analytics/AnalyticsListPage'
import { PublicCatalogPage } from '@/features/public/PublicCatalogPage'
import { PublicDatasetPage } from '@/features/public/PublicDatasetPage'
import { PublicDashboardsPage } from '@/features/public/PublicDashboardsPage'
import { PublicApiPage } from '@/features/public/PublicApiPage'
import { PublicLegalPage } from '@/features/public/PublicLegalPage'
import { NotificationsPage } from '@/features/notifications/NotificationsPage'
import { NotificationPreferencesPage } from '@/features/notifications/NotificationPreferencesPage'
import { TenantSettingsPage } from '@/features/settings/admin/TenantSettingsPage'
import { MembersPage } from '@/features/settings/admin/MembersPage'
import { ApiKeysPage } from '@/features/settings/admin/ApiKeysPage'
import { AuditPage } from '@/features/settings/admin/AuditPage'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <PublicLayout />,
    children: [
      { index: true, element: <Home /> },
      { path: 'catalogo', element: <PublicCatalogPage /> },
      { path: 'catalogo/:datasetId', element: <PublicDatasetPage /> },
      {
        path: 'mapa',
        lazy: async () => {
          const { MapPage } = await import('@/features/gis/MapPage')
          return { element: <MapPage publicMode /> }
        },
      },
      { path: 'tableros', element: <PublicDashboardsPage /> },
      {
        path: 'tableros/:slug',
        lazy: async () => {
          const { PublicDashboardPage } = await import('@/features/analytics/PublicDashboardPage')
          return { element: <PublicDashboardPage /> }
        },
      },
      { path: 'api', element: <Navigate to="/desarrolladores" replace /> },
      { path: 'desarrolladores', element: <PublicApiPage /> },
      { path: 'legal', element: <PublicLegalPage /> },
    ],
  },
  {
    path: '/login',
    element: <LoginPage />,
  },
  {
    path: '/recuperar',
    element: <ForgotPasswordPage />,
  },
  {
    path: '/recuperar/:token',
    element: <PasswordResetPage />,
  },
  {
    path: '/invitaciones/:token',
    element: <InvitationAcceptPage />,
  },
  {
    path: '/admin/login',
    element: <PlatformLoginPage />,
  },
  {
    path: '/gestion',
    element: (
      <RequireTenantAuth>
        <AppLayout />
      </RequireTenantAuth>
    ),
    children: [
      { index: true, element: <Navigate to="catalogo" replace /> },
      {
        path: 'catalogo',
        element: (
          <RequirePermission permission="dataset:read">
            <CatalogPage />
          </RequirePermission>
        ),
      },
      {
        path: 'catalogo/nuevo',
        element: (
          <RequirePermission permission="dataset:write">
            <DatasetCreatePage />
          </RequirePermission>
        ),
      },
      {
        path: 'catalogo/:datasetId',
        element: (
          <RequirePermission permission="dataset:read">
            <DatasetDetailPage />
          </RequirePermission>
        ),
      },
      {
        path: 'catalogo/:datasetId/esquema',
        element: (
          <RequirePermission permission="dataset:write">
            <SchemaBuilderPage />
          </RequirePermission>
        ),
      },
      {
        path: 'catalogo/:datasetId/registros',
        element: (
          <RequirePermission permission="dataset:read">
            <RecordsPage />
          </RequirePermission>
        ),
      },
      {
        path: 'catalogo/:datasetId/ingesta',
        element: (
          <RequirePermission permission="dataset:write">
            <IngestionWizardPage />
          </RequirePermission>
        ),
      },
      {
        path: 'mapa',
        lazy: async () => {
          const { MapPage } = await import('@/features/gis/MapPage')
          return {
            element: (
              <RequirePermission permission="dataset:read">
                <MapPage />
              </RequirePermission>
            ),
          }
        },
      },
      {
        path: 'explorador',
        lazy: async () => {
          const { ExplorerPage } = await import('@/features/explorer/ExplorerPage')
          return {
            element: (
              <RequirePermission permission="dataset:read">
                <ExplorerPage />
              </RequirePermission>
            ),
          }
        },
      },
      {
        path: 'indicadores',
        element: (
          <RequirePermission permission="analytics:read">
            <AnalyticsListPage />
          </RequirePermission>
        ),
      },
      {
        path: 'indicadores/:dashboardId',
        lazy: async () => {
          const { DashboardPage } = await import('@/features/analytics/DashboardPage')
          return {
            element: (
              <RequirePermission permission="analytics:read">
                <DashboardPage />
              </RequirePermission>
            ),
          }
        },
      },
      {
        path: 'ingestion',
        element: (
          <RequirePermission permission="dataset:read">
            <IngestionOverviewPage />
          </RequirePermission>
        ),
      },
      {
        path: 'gobernanza',
        element: (
          <RequirePermission permission="governance:read">
            <GovernanceListPage />
          </RequirePermission>
        ),
      },
      {
        path: 'gobernanza/:changesetId',
        element: (
          <RequirePermission permission="governance:read">
            <GovernanceDetailPage />
          </RequirePermission>
        ),
      },
      { path: 'notificaciones', element: <NotificationsPage /> },
      {
        path: 'ajustes/organizacion',
        element: (
          <RequirePermission permission="tenant:read">
            <TenantSettingsPage />
          </RequirePermission>
        ),
      },
      {
        path: 'ajustes/usuarios',
        element: (
          <RequirePermission permission="member:read">
            <MembersPage />
          </RequirePermission>
        ),
      },
      {
        path: 'ajustes/api-keys',
        element: (
          <RequirePermission permission="tenant:manage">
            <ApiKeysPage />
          </RequirePermission>
        ),
      },
      {
        path: 'ajustes/auditoria',
        element: (
          <RequirePermission permission="audit:read">
            <AuditPage />
          </RequirePermission>
        ),
      },
      {
        path: 'ajustes/notificaciones',
        element: <NotificationPreferencesPage />,
      },
      {
        path: 'ajustes/dependencias',
        element: (
          <RequirePermission permission="dependency:read">
            <DependenciesPage />
          </RequirePermission>
        ),
      },
      {
        path: 'ajustes/roles',
        element: (
          <RequirePermission permission="role:read">
            <RolesPage />
          </RequirePermission>
        ),
      },
      {
        path: 'ajustes/conectores',
        element: (
          <RequirePermission permission="connector:read">
            <ConnectorsPage />
          </RequirePermission>
        ),
      },
      { path: 'acceso-denegado', element: <AccessDeniedPage /> },
    ],
  },
  {
    path: '/admin',
    element: (
      <RequirePlatformAuth>
        <AdminLayout />
      </RequirePlatformAuth>
    ),
    children: [
      { index: true, element: <Navigate to="tenants" replace /> },
      { path: 'tenants', element: <PlatformTenantsPage /> },
      { path: 'organizacion', element: <Navigate to="tenants" replace /> },
      { path: 'permisos', element: <Navigate to="tenants" replace /> },
      { path: 'auditoria', element: <PlatformAuditPage /> },
    ],
  },
  {
    path: '*',
    element: <NotFound />,
  },
])
