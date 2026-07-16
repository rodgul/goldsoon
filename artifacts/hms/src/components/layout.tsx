import React, { useState } from "react";
import { Link, useLocation } from "wouter";
import { useUser, useClerk } from "@clerk/react";
import {
  LayoutDashboard,
  Users,
  Building2,
  Pill,
  FileText,
  Stethoscope,
  Microscope,
  Box,
  MonitorCheck,
  Calculator,
  Wallet,
  Briefcase,
  PieChart,
  Bell,
  Settings as SettingsIcon,
  ShieldCheck,
  LogOut,
  Menu,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";

interface LayoutProps {
  children: React.ReactNode;
  title?: string;
}

const navItems = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard, section: "Core" },
  { name: "Patients", href: "/patients", icon: Users, section: "Clinical" },
  { name: "Prescriptions", href: "/prescriptions", icon: FileText, section: "Clinical" },
  { name: "Laboratory", href: "/laboratory", icon: Microscope, section: "Clinical" },
  { name: "Surgery", href: "/surgery", icon: Stethoscope, section: "Clinical" },
  { name: "Pharmacy", href: "/pharmacy", icon: Pill, section: "Pharmacy & Inventory" },
  { name: "Inventory", href: "/inventory", icon: Box, section: "Pharmacy & Inventory" },
  { name: "Assets", href: "/assets", icon: MonitorCheck, section: "Pharmacy & Inventory" },
  { name: "Vendors", href: "/vendors", icon: Briefcase, section: "Pharmacy & Inventory" },
  { name: "Employees", href: "/employees", icon: Users, section: "Administrative" },
  { name: "Departments", href: "/departments", icon: Building2, section: "Administrative" },
  { name: "Accounts", href: "/accounts", icon: ShieldCheck, section: "Administrative" },
  { name: "Accounting", href: "/accounting", icon: Calculator, section: "Finance" },
  { name: "Payroll", href: "/payroll", icon: Wallet, section: "Finance" },
  { name: "Reports", href: "/reports", icon: PieChart, section: "Analysis" },
  { name: "Settings", href: "/settings", icon: SettingsIcon, section: "System" },
];

const ROLE_LABELS: Record<string, string> = {
  admin: "Admin",
  doctor: "Doctor",
  patient: "Patient",
};

export function Layout({ children, title }: LayoutProps) {
  const [location] = useLocation();
  const { user } = useUser();
  const { signOut } = useClerk();
  const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const role = (user?.publicMetadata as { role?: string } | undefined)?.role;
  const roleLabel = role ? ROLE_LABELS[role] ?? role : undefined;

  const sections = Array.from(new Set(navItems.map((item) => item.section)));

  return (
    <div className="flex h-[100dvh] w-full bg-slate-50 dark:bg-slate-950 overflow-hidden">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-64 flex-col border-r border-slate-200 dark:border-slate-800 bg-sidebar">
        <div className="flex h-16 items-center px-6 border-b border-sidebar-border">
          <Link href="/dashboard" className="flex items-center gap-2">
            <img src={`${basePath}/logo.svg`} alt="HMS Logo" className="w-8 h-8" />
            <span className="font-bold text-lg text-sidebar-foreground tracking-tight">Nexus HMS</span>
          </Link>
        </div>
        <ScrollArea className="flex-1 py-4">
          <div className="px-4 space-y-6">
            {sections.map((section) => (
              <div key={section} className="space-y-1">
                <h4 className="text-xs font-semibold text-sidebar-foreground/50 uppercase tracking-wider px-2 mb-2">
                  {section}
                </h4>
                {navItems
                  .filter((item) => item.section === section)
                  .map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                        location.startsWith(item.href)
                          ? "bg-sidebar-primary text-sidebar-primary-foreground"
                          : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                      }`}
                    >
                      <item.icon className="w-4 h-4" />
                      {item.name}
                    </Link>
                  ))}
              </div>
            ))}
          </div>
        </ScrollArea>
        <div className="p-4 border-t border-sidebar-border mt-auto">
          <div className="flex items-center gap-3">
            <Avatar className="w-9 h-9 border border-sidebar-border">
              <AvatarImage src={user?.imageUrl} />
              <AvatarFallback className="bg-sidebar-accent text-sidebar-foreground">
                {user?.firstName?.charAt(0)}
                {user?.lastName?.charAt(0)}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5">
                <p className="text-sm font-medium text-sidebar-foreground truncate">
                  {user?.fullName}
                </p>
                {roleLabel && (
                  <Badge className="bg-sidebar-primary/15 text-sidebar-primary hover:bg-sidebar-primary/15 text-[10px] px-1.5 py-0 h-4 shrink-0">
                    {roleLabel}
                  </Badge>
                )}
              </div>
              <p className="text-xs text-sidebar-foreground/60 truncate">
                {user?.primaryEmailAddress?.emailAddress}
              </p>
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8 text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent">
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>My Account</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/settings" className="cursor-pointer">
                    <SettingsIcon className="w-4 h-4 mr-2" />
                    Account Settings
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => signOut({ redirectUrl: basePath || "/" })} className="text-red-600 focus:text-red-600 cursor-pointer">
                  <LogOut className="w-4 h-4 mr-2" />
                  Sign Out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0">
        {/* Top Nav */}
        <header className="h-16 flex items-center justify-between px-4 sm:px-6 lg:px-8 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm z-10">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden"
              onClick={() => setIsMobileNavOpen(!isMobileNavOpen)}
            >
              <Menu className="w-5 h-5" />
            </Button>
            <h1 className="text-xl font-semibold text-slate-800 dark:text-slate-100 hidden sm:block">
              {title || "Overview"}
            </h1>
          </div>
          
          <div className="flex items-center gap-3">
            {roleLabel && (
              <Badge
                variant="outline"
                className="hidden sm:flex items-center gap-1 border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-50"
              >
                <ShieldCheck className="w-3 h-3" />
                {roleLabel}
              </Badge>
            )}
            <Link href="/notifications">
              <Button variant="ghost" size="icon" className="relative text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100">
                <Bell className="w-5 h-5" />
                <span className="absolute top-2 right-2 w-2 h-2 bg-blue-600 rounded-full border-2 border-white dark:border-slate-900" />
              </Button>
            </Link>
          </div>
        </header>

        {/* Page Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <div className="max-w-7xl mx-auto">
            {children}
          </div>
        </div>
      </main>

      {/* Mobile Sidebar Overlay */}
      {isMobileNavOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div className="fixed inset-0 bg-black/50" onClick={() => setIsMobileNavOpen(false)} />
          <div className="relative flex-1 flex flex-col max-w-xs w-full bg-sidebar">
            <div className="flex h-16 items-center px-6 border-b border-sidebar-border">
              <Link href="/dashboard" className="flex items-center gap-2" onClick={() => setIsMobileNavOpen(false)}>
                <img src={`${basePath}/logo.svg`} alt="HMS Logo" className="w-8 h-8" />
                <span className="font-bold text-lg text-sidebar-foreground">Nexus HMS</span>
              </Link>
            </div>
            <ScrollArea className="flex-1 py-4">
              <div className="px-4 space-y-6">
                {sections.map((section) => (
                  <div key={section} className="space-y-1">
                    <h4 className="text-xs font-semibold text-sidebar-foreground/50 uppercase tracking-wider px-2 mb-2">
                      {section}
                    </h4>
                    {navItems
                      .filter((item) => item.section === section)
                      .map((item) => (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setIsMobileNavOpen(false)}
                          className={`flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                            location.startsWith(item.href)
                              ? "bg-sidebar-primary text-sidebar-primary-foreground"
                              : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                          }`}
                        >
                          <item.icon className="w-4 h-4" />
                          {item.name}
                        </Link>
                      ))}
                  </div>
                ))}
              </div>
            </ScrollArea>
          </div>
        </div>
      )}
    </div>
  );
}
