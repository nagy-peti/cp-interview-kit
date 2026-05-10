import { useCallback, useMemo, ReactNode } from 'react';
import GridLayout, { WidthProvider } from 'react-grid-layout';
import 'react-grid-layout/css/styles.css';
import 'react-resizable/css/styles.css';
import { useQueryClient } from '@tanstack/react-query';
import { useUpdateWidget } from '../../hooks/useDashboard';

interface Widget {
  id: string;
  name: string;
  type: string;
  config: any;
  position: { x: number; y: number; w: number; h: number };
}

interface DashboardGridProps {
  dashboardId: string;
  widgets: Widget[];
  children: ReactNode;
}
const AutoWidthGridLayout = WidthProvider(GridLayout);

export default function DashboardGrid({ dashboardId, widgets, children }: DashboardGridProps) {
  const queryClient = useQueryClient();
  const savePosition = useUpdateWidget(dashboardId);

  const layout = useMemo(() => widgets.map((widget) => ({
    i: widget.id,
    x: widget.position?.x ?? 0,
    y: widget.position?.y ?? 0,
    w: widget.position?.w ?? 4,
    h: widget.position?.h ?? 3,
    minW: 2,
    minH: 2,
  })), [widgets]);

  const handleStopEvent = useCallback(
    (_layout: any[], _oldItem: any, newItem: any) => {
      const position = { x: newItem.x, y: newItem.y, w: newItem.w, h: newItem.h };

      queryClient.setQueryData(['dashboard-data', dashboardId], (old: any) => {
        if (!old) return old;
        return {
          ...old,
          dashboard: {
            ...old.dashboard,
            widgets: old.dashboard.widgets.map((w: any) =>
              w.id === newItem.i ? { ...w, position } : w
            ),
          },
        };
      });

      savePosition.mutate({ widgetId: newItem.i, data: { position } });
    },
    [dashboardId, queryClient, savePosition.mutate]
  );

  return (
    <div className="dashboard-grid">
      <AutoWidthGridLayout
        className="layout"
        layout={layout}
        cols={12}
        rowHeight={100}
        onDragStop={handleStopEvent}
        onResizeStop={handleStopEvent}
        draggableHandle=".widget-drag-handle"
        compactType={null}
        preventCollision={true}
      >
        {children}
      </AutoWidthGridLayout>
    </div>
  );
}
