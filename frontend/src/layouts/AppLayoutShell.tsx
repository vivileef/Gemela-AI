import { Outlet } from 'react-router-dom';
import { AppLayout } from '@/layouts/AppLayout';
import { usePageHeaderStore } from '@/stores/page-header.store';

export function AppLayoutShell() {
  const title = usePageHeaderStore((state) => state.title);
  const actions = usePageHeaderStore((state) => state.actions);

  return (
    <AppLayout title={title} actions={actions}>
      <Outlet />
    </AppLayout>
  );
}
