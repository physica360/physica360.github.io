import { Logo } from '@/components/Logo';

export default function SidebarLogo({
  collapsed = false,
}: {
  collapsed?: boolean;
}) {
  return <Logo variant={collapsed ? 'icon' : 'full'} size={collapsed ? 28 : 30} />;
}
