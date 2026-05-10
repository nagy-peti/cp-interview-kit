import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchDashboards, createDashboard } from '../services/api';
import CreateDashboardModal from '../components/Dashboard/CreateDashboardModal';
import { useWebSocketMessage } from '../hooks/useWebSocket';

interface Dashboard {
  id: string;
  name: string;
  description?: string;
  _count?: { widgets: number };
}

const PAGE_SIZE = 9;

export default function DashboardList() {
  const queryClient = useQueryClient();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ['dashboards', page],
    queryFn: () => fetchDashboards({ limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE }),
  });

  const dashboards: Dashboard[] = data?.dashboards ?? [];
  const totalPages = Math.max(1, Math.ceil((data?.total ?? 0) / PAGE_SIZE));

  useWebSocketMessage('dashboard_created', () => {
    console.log("dashboard_created");
    queryClient.invalidateQueries({ queryKey: ['dashboards'], exact: false });
  });

  const createDashboardMutation = useMutation({
    mutationFn: createDashboard,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dashboards'], exact: false });
      setShowCreateModal(false);
    },
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Loading dashboards...</div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Dashboards</h1>
        <button
          onClick={() => setShowCreateModal(true)}
          className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700"
        >
          Create Dashboard
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {dashboards.map((dashboard) => (
          <a
            key={dashboard.id}
            href={`/dashboard/${dashboard.id}`}
            className="block bg-white rounded-lg shadow-md p-4 hover:shadow-lg transition-shadow"
          >
            <h2 className="text-lg font-semibold">{dashboard.name}</h2>
            <p className="text-gray-500 text-sm mt-1">
              {dashboard.description || 'No description'}
            </p>
            <div className="mt-2 text-sm text-gray-400">
              {dashboard._count?.widgets || 0} widgets
            </div>
          </a>
        ))}

        {dashboards.length === 0 && (
          <div className="col-span-full text-center py-12 text-gray-500">
            No dashboards yet. Create your first dashboard to get started.
          </div>
        )}
      </div>

      {totalPages > 1 && (
        <div className="mt-6 flex items-center justify-center gap-4">
          <button
            onClick={() => setPage(p => p - 1)}
            disabled={page === 1}
            className="px-4 py-2 border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Previous
          </button>
          <span className="text-sm text-gray-500">
            Page {page} of {totalPages}
          </span>
          <button
            onClick={() => setPage(p => p + 1)}
            disabled={page === totalPages}
            className="px-4 py-2 border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Next
          </button>
        </div>
      )}

      {showCreateModal && (
        <CreateDashboardModal
          onClose={() => setShowCreateModal(false)}
          onSubmit={(data) => createDashboardMutation.mutate(data)}
          isLoading={createDashboardMutation.isPending}
        />
      )}
    </div>
  );
}
