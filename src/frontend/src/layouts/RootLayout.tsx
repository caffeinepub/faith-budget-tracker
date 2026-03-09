import { cn } from "@/lib/utils";
import { Link, Outlet, useRouterState } from "@tanstack/react-router";
import { BarChart3, History, LayoutDashboard, PlusCircle } from "lucide-react";

const NAV_ITEMS = [
  {
    to: "/",
    label: "Dashboard",
    icon: LayoutDashboard,
    ocid: "nav.dashboard.link",
  },
  { to: "/add", label: "Add", icon: PlusCircle, ocid: "nav.add.link" },
  { to: "/history", label: "History", icon: History, ocid: "nav.history.link" },
  {
    to: "/reports",
    label: "Reports",
    icon: BarChart3,
    ocid: "nav.reports.link",
  },
] as const;

export function RootLayout() {
  const routerState = useRouterState();
  const currentPath = routerState.location.pathname;

  return (
    <div className="min-h-screen mesh-bg flex flex-col">
      {/* Main content */}
      <main className="flex-1 pb-nav overflow-y-auto scrollbar-thin">
        <Outlet />
      </main>

      {/* Bottom Navigation */}
      <nav
        className="fixed bottom-0 left-0 right-0 z-50 bg-card/95 backdrop-blur-md border-t border-border shadow-lg"
        style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
      >
        <div className="flex items-stretch h-16 max-w-lg mx-auto">
          {NAV_ITEMS.map(({ to, label, icon: Icon, ocid }) => {
            const isActive =
              to === "/" ? currentPath === "/" : currentPath.startsWith(to);
            return (
              <Link
                key={to}
                to={to}
                data-ocid={ocid}
                className={cn(
                  "flex-1 flex flex-col items-center justify-center gap-1 transition-all duration-200 relative",
                  "min-h-[44px] touch-manipulation",
                  isActive
                    ? "text-primary"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {isActive && (
                  <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-full bg-primary" />
                )}
                <Icon
                  className={cn(
                    "transition-all duration-200",
                    isActive ? "h-5 w-5 scale-110" : "h-5 w-5",
                  )}
                />
                <span
                  className={cn(
                    "text-[10px] font-medium leading-none",
                    isActive ? "font-semibold" : "",
                  )}
                >
                  {label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
