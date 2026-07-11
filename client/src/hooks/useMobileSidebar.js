import { useCallback, useState } from 'react';

/**
 * Shared open/close state for the off-canvas sidebar drawer used by every
 * legacy dashboard (trustee/treasurer/secretary/member/pro) on tablet/mobile
 * widths (see .expanded-sidebar / .mobile-sidebar-toggle in legacy.css).
 */
export function useMobileSidebar() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const toggleSidebar = useCallback(() => setSidebarOpen((v) => !v), []);
  const closeSidebar = useCallback(() => setSidebarOpen(false), []);
  return { sidebarOpen, toggleSidebar, closeSidebar };
}
