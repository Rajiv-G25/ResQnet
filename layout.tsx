"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import {
  Shield, Activity, Brain, AlertTriangle, Map, Target, LayoutDashboard,
  Database, Settings, LogOut, ChevronLeft, ChevronRight, Menu, Bell
} from "lucide-react";
import { cn } from "@/lib/utils";

const navGroups = [
  {
    label: "COMMAND",
    items: [
      { href: "/operations", icon: Activity, label: "Overview", exact: true },
      { href: "/operations/investigate", icon: Brain, label: "AI Investigation" },
      { href: "/operations/incidents", icon: AlertTriangle, label: "Incidents" },
      { href: "/operations/map", icon: Map, label: "Emergency Map" },
    ],
  },
  {
    label: "WORKSPACE",
    items: [
      { href: "/operations/missions", icon: Target, label: "Missions" },
      { href: "/operations/dashboard", icon: LayoutDashboard, label: "Dashboards" },
      { href: "/operations/data", icon: Database, label: "Data Explorer" },
    ],
  },
  {
    label: "SYSTEM",
    items: [
      { href: "/operations/settings", icon: Settings, label: "Settings" },
    ],
  },
];

export default function OperationsLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [user, setUser] = useState<{ name: string; email: string; role: string } | null>(null);

  useEffect(() => {
    const stored = localStorage.getItem("resqnet_user");
    if (stored) setUser(JSON.parse(stored));
    const token = localStorage.getItem("resqnet_token");
    if (!token && !pathname.includes("/login")) {
      router.push("/operations/login");
    }
  }, []);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    localStorage.removeItem("resqnet_token");
    localStorage.removeItem("resqnet_user");
    router.push("/operations/login");
  }

  if (pathname === "/operations/login") return <>{children}</>;

  return (
    <div className="min-h-screen bg-slate-950 text-white flex">
      {/* Sidebar */}
      <aside className={cn(
        "bg-slate-900 border-r border-slate-800 flex flex-col transition-all duration-300 flex-shrink-0",
        collapsed ? "w-16" : "w-56"
      )}>
        {/* Logo */}
        <div className="p-4 border-b border-slate-800 flex items-center gap-3">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center flex-shrink-0">
            <Shield className="w-4 h-4 text-white" />
          </div>
          {!collapsed && (
            <div className="flex-1 min-w-0">
              <div className="font-bold text-sm leading-none">ResQNet AI</div>
              <div className="text-slate-500 text-xs mt-0.5">Operations</div>
            </div>
          )}
          <button onClick={() => setCollapsed(!collapsed)} className="text-slate-500 hover:text-white flex-shrink-0 ml-auto">
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 py-4 overflow-y-auto">
          {navGroups.map((group) => (
            <div key={group.label} className="mb-4">
              {!collapsed && (
                <div className="text-slate-500 text-xs font-semibold tracking-wider px-4 py-2">{group.label}</div>
              )}
              {group.items.map((item) => {
                const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
                return (
                  <Link key={item.href} href={item.href}
                    className={cn(
                      "flex items-center gap-3 px-4 py-2.5 transition-colors text-sm",
                      collapsed ? "justify-center" : "",
                      active ? "bg-blue-600/20 text-blue-400 border-r-2 border-blue-400" : "text-slate-400 hover:text-white hover:bg-slate-800"
                    )}
                    title={collapsed ? item.label : undefined}
                  >
                    <item.icon className="w-4 h-4 flex-shrink-0" />
                    {!collapsed && item.label}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        {/* User */}
        <div className="border-t border-slate-800 p-4">
          {!collapsed ? (
            <div className="flex items-center gap-3">
              <div className="w-7 h-7 rounded-full bg-blue-600 flex items-center justify-center text-xs font-bold flex-shrink-0">
                {user?.name?.[0] || "O"}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-white font-medium truncate">{user?.name || "Operator"}</p>
                <p className="text-xs text-slate-400">{user?.role}</p>
              </div>
              <button onClick={handleLogout} className="text-slate-500 hover:text-red-400" title="Logout">
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button onClick={handleLogout} className="text-slate-500 hover:text-red-400 w-full flex justify-center" title="Logout">
              <LogOut className="w-4 h-4" />
            </button>
          )}
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <header className="bg-slate-900/80 backdrop-blur border-b border-slate-800 px-6 py-3.5 flex items-center justify-between sticky top-0 z-40">
          <div>
            <h1 className="text-sm font-semibold text-white">Emergency Operations</h1>
            <p className="text-slate-400 text-xs">Real-time emergency monitoring & AI investigation</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 text-green-400 text-xs font-medium">
              <div className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse"></div>
              System Live
            </div>
            <button className="text-slate-400 hover:text-white relative">
              <Bell className="w-5 h-5" />
              <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-red-500 rounded-full text-white text-[8px] flex items-center justify-center">3</span>
            </button>
          </div>
        </header>

        {/* Page content */}
        <div className="flex-1 overflow-y-auto p-6">
          {children}
        </div>
      </main>
    </div>
  );
}
