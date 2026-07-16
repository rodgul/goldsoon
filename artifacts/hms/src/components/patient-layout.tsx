import React, { useState } from "react";
import { Link, useLocation } from "wouter";
import { useUser, useClerk } from "@clerk/react";
import {
  LayoutDashboard,
  FileText,
  Calendar,
  Receipt,
  MessageCircle,
  LogOut,
  Menu,
  ChevronRight,
  Stethoscope,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";

interface PatientLayoutProps {
  children: React.ReactNode;
  title?: string;
}

const navItems = [
  { name: "Dashboard", href: "/patient/dashboard", icon: LayoutDashboard, section: "Overview" },
  { name: "My Records", href: "/patient/records", icon: FileText, section: "Health" },
  { name: "Appointments", href: "/patient/appointments", icon: Calendar, section: "Health" },
  { name: "Messages", href: "/patient/messages", icon: MessageCircle, section: "Health" },
  { name: "Billing", href: "/patient/billing", icon: Receipt, section: "Account" },
];

export function PatientLayout({ children, title }: PatientLayoutProps) {
  const [location] = useLocation();
  const { user } = useUser();
  const { signOut } = useClerk();
  const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);

  const sections = Array.from(new Set(navItems.map((item) => item.section)));

  const SidebarContent = () => (
    <>
      <div className="flex h-16 items-center px-6 border-b border-sidebar-border">
        <Link href="/patient/dashboard" className="flex items-center gap-2" onClick={() => setIsMobileNavOpen(false)}>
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
              <Badge className="bg-blue-500/15 text-blue-700 hover:bg-blue-500/15 text-[10px] px-1.5 py-0 h-4 shrink-0">
                Patient
              </Badge>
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
              <DropdownMenuItem
                onClick={() => signOut({ redirectUrl: basePath || "/" })}
                className="text-red-600 focus:text-red-600 cursor-pointer"
              >
                <LogOut className="w-4 h-4 mr-2" />
                Sign Out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </>
  );

  return (
    <div className="flex h-[100dvh] w-full bg-slate-50 dark:bg-slate-950 overflow-hidden">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-64 flex-col border-r border-slate-200 dark:border-slate-800 bg-sidebar">
        <SidebarContent />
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
              {title || "Patient Portal"}
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <Badge
              variant="outline"
              className="hidden sm:flex items-center gap-1 border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-50"
            >
              <Stethoscope className="w-3 h-3" />
              Patient
            </Badge>
          </div>
        </header>

        {/* Page Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <div className="max-w-7xl mx-auto">{children}</div>
        </div>
      </main>

      {/* Mobile Sidebar Overlay */}
      {isMobileNavOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div className="fixed inset-0 bg-black/50" onClick={() => setIsMobileNavOpen(false)} />
          <div className="relative flex flex-col max-w-xs w-full bg-sidebar">
            <SidebarContent />
          </div>
        </div>
      )}
    </div>
  );
}
