import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  fetchDashboardData,
  createWidget,
  duplicateDashboard,
  shareDashboard,
} from '../services/api';
import DashboardGrid from '../components/Dashboard/DashboardGrid';
import WidgetContainer from '../components/Dashboard/WidgetContainer';
import AddWidgetModal from '../components/Dashboard/AddWidgetModal';

export default function Dashboard() {
  const { dashboardId } = useParams();
  const queryClient = useQueryClient();

  const [showAddWidgetModal, setShowAddWidgetModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [shareUrl, setShareUrl] = useState<string | null>(null);

  const { data: batchData, isLoading, isError: widgetsError } = useQuery({
    queryKey: ['dashboard-data', dashboardId],
    queryFn: () => fetchDashboardData(dashboardId!),
  });

  const currentDashboard = batchData?.dashboard;

  const widgetDataMap = new Map<string, any>(
    batchData?.widgetData?.map(
      ({ widgetId, data }: { widgetId: string; data: any }) => [widgetId, data]
    ) ?? []
  );

  // Create widget mutation
  const createWidgetMutation = useMutation({
    mutationFn: (data: { name: string; type: string; config: any }) =>
      createWidget(dashboardId!, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dashboard-data', dashboardId] });
      setShowAddWidgetModal(false);
    },
  });

  // Intentional flaw: Duplicate doesn't redirect to new dashboard
  const duplicateMutation = useMutation({
    mutationFn: () => duplicateDashboard(dashboardId!),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['dashboards'] });
      // Intentional flaw: not navigating to the new dashboard
      console.log('Dashboard duplicated:', data.id);
    },
  });

  // Share dashboard mutation
  const shareMutation = useMutation({
    mutationFn: () => shareDashboard(dashboardId!, { isPublic: true }),
    onSuccess: (data) => {
      // Intentional flaw: Share URL shown but no copy button
      setShareUrl(`${window.location.origin}/shared/${data.shareId}`);
    },
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Loading dashboard...</div>
      </div>
    );
  }

  if (!currentDashboard) {
    return (
      <div className="text-center py-12 text-gray-500">
        Dashboard not found
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="mb-4 flex justify-between items-start">
        <div>
          <h2 className="text-xl font-semibold">{currentDashboard.name}</h2>
          {currentDashboard.description && (
            <p className="text-gray-500">{currentDashboard.description}</p>
          )}
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => duplicateMutation.mutate()}
            disabled={duplicateMutation.isPending}
            className="border border-gray-300 px-4 py-2 rounded-md hover:bg-gray-50"
          >
            {duplicateMutation.isPending ? 'Duplicating...' : 'Duplicate'}
          </button>
          <button
            onClick={() => setShowShareModal(true)}
            className="border border-gray-300 px-4 py-2 rounded-md hover:bg-gray-50"
          >
            Share
          </button>
          <button
            onClick={() => setShowAddWidgetModal(true)}
            className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700"
          >
            Add Widget
          </button>
        </div>
      </div>

      <DashboardGrid dashboardId={currentDashboard.id} widgets={currentDashboard.widgets}>
        {currentDashboard.widgets.map((widget) => (
          <WidgetContainer
            key={widget.id}
            widget={widget}
            dashboardId={currentDashboard.id}
            data={widgetDataMap.get(widget.id)}
            isLoading={isLoading}
            isError={widgetsError}
          />
        ))}
      </DashboardGrid>

      {showAddWidgetModal && (
        <AddWidgetModal
          onClose={() => setShowAddWidgetModal(false)}
          onSubmit={(data) => createWidgetMutation.mutate(data)}
          isLoading={createWidgetMutation.isPending}
        />
      )}

      {/* Share Modal - Intentional flaw: no copy button for share URL */}
      {showShareModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-lg max-w-md w-full mx-4">
            <div className="p-4 border-b flex justify-between items-center">
              <h2 className="text-lg font-semibold">Share Dashboard</h2>
              <button
                onClick={() => {
                  setShowShareModal(false);
                  setShareUrl(null);
                }}
                className="text-gray-500 hover:text-gray-700"
              >
                &times;
              </button>
            </div>
            <div className="p-4">
              {shareUrl ? (
                <div>
                  <p className="text-sm text-gray-600 mb-2">
                    Anyone with this link can view the dashboard:
                  </p>
                  {/* Intentional flaw: URL shown but no copy button */}
                  <div className="font-mono text-sm bg-gray-100 p-3 rounded break-all">
                    {shareUrl}
                  </div>
                </div>
              ) : (
                <div>
                  <p className="text-gray-600 mb-4">
                    Create a public link to share this dashboard with anyone.
                  </p>
                  <button
                    onClick={() => shareMutation.mutate()}
                    disabled={shareMutation.isPending}
                    className="w-full bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 disabled:opacity-50"
                  >
                    {shareMutation.isPending ? 'Creating Link...' : 'Create Share Link'}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
