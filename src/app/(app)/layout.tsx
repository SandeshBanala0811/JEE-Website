import { RouteAppShell } from '@/components/jee/route-app-shell'

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <RouteAppShell>{children}</RouteAppShell>
}
