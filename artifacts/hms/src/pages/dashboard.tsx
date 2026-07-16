import { Layout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useGetDashboardStats, useGetDashboardActivity } from "@workspace/api-client-react";
import { Users, UserPlus, Stethoscope, Pill, Microscope, Calendar, ArrowRight, Activity, TrendingUp, AlertTriangle, FileText } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { format, parseISO } from "date-fns";

export default function Dashboard() {
  const { data: stats, isLoading: isLoadingStats } = useGetDashboardStats();
  const { data: activity, isLoading: isLoadingActivity } = useGetDashboardActivity();

  return (
    <Layout title="Dashboard">
      <div className="flex flex-col gap-8">
        
        {/* Top Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Total Patients"
            value={stats?.totalPatients}
            icon={Users}
            loading={isLoadingStats}
            trend="+12%"
            href="/patients"
          />
          <StatCard
            title="Admitted Patients"
            value={stats?.inpatients}
            icon={UserPlus}
            loading={isLoadingStats}
            variant="blue"
            href="/patients?status=admitted"
          />
          <StatCard
            title="Scheduled Surgeries"
            value={stats?.scheduledSurgeries}
            icon={Calendar}
            loading={isLoadingStats}
            variant="blue"
            href="/surgery"
          />
          <StatCard
            title="Low Stock Medicines"
            value={stats?.lowStockMedicines}
            icon={AlertTriangle}
            loading={isLoadingStats}
            variant="destructive"
            href="/pharmacy?low_stock=true"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Chart / secondary stats */}
          <div className="lg:col-span-2 space-y-8">
            <Card>
              <CardHeader>
                <CardTitle>Department Overview</CardTitle>
                <CardDescription>Key metrics across hospital departments</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="flex items-center gap-4 p-4 rounded-lg bg-slate-50 border border-slate-100">
                    <div className="p-3 bg-indigo-100 text-indigo-700 rounded-lg">
                      <Stethoscope className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm text-slate-500 font-medium">Doctors</p>
                      <h4 className="text-2xl font-bold text-slate-900">{isLoadingStats ? <Skeleton className="h-8 w-12" /> : stats?.totalDoctors}</h4>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 p-4 rounded-lg bg-slate-50 border border-slate-100">
                    <div className="p-3 bg-emerald-100 text-emerald-700 rounded-lg">
                      <Microscope className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm text-slate-500 font-medium">Lab Reports Today</p>
                      <h4 className="text-2xl font-bold text-slate-900">{isLoadingStats ? <Skeleton className="h-8 w-12" /> : stats?.todayLabReports}</h4>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 p-4 rounded-lg bg-slate-50 border border-slate-100">
                    <div className="p-3 bg-orange-100 text-orange-700 rounded-lg">
                      <Pill className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm text-slate-500 font-medium">Medicines</p>
                      <h4 className="text-2xl font-bold text-slate-900">{isLoadingStats ? <Skeleton className="h-8 w-12" /> : stats?.totalMedicines}</h4>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Quick Actions */}
            <h3 className="text-lg font-semibold text-slate-800 tracking-tight">Quick Actions</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <QuickAction title="New Patient" icon={UserPlus} href="/patients/new" />
              <QuickAction title="Prescribe" icon={FileText} href="/prescriptions/new" />
              <QuickAction title="Add Lab Result" icon={Microscope} href="/laboratory" />
              <QuickAction title="Add Medicine" icon={Pill} href="/pharmacy" />
            </div>
          </div>

          {/* Activity Feed */}
          <div className="lg:col-span-1">
            <Card className="h-full flex flex-col">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2">
                    <Activity className="w-5 h-5 text-blue-600" />
                    Live Activity
                  </CardTitle>
                </div>
                <CardDescription>Recent hospital operations</CardDescription>
              </CardHeader>
              <CardContent className="flex-1 overflow-hidden">
                {isLoadingActivity ? (
                  <div className="space-y-4">
                    {[1, 2, 3, 4, 5].map(i => (
                      <div key={i} className="flex gap-4">
                        <Skeleton className="w-2 h-2 rounded-full mt-2" />
                        <div className="space-y-2 flex-1">
                          <Skeleton className="h-4 w-3/4" />
                          <Skeleton className="h-3 w-1/4" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : activity?.length === 0 ? (
                  <div className="text-center py-8 text-slate-500">
                    No recent activity
                  </div>
                ) : (
                  <div className="relative before:absolute before:inset-0 before:ml-[11px] before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-slate-200 before:to-transparent">
                    <div className="space-y-6 relative">
                      {activity?.slice(0, 8).map((item) => (
                        <div key={item.id} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                          <div className="flex items-center justify-center w-6 h-6 rounded-full border border-white bg-slate-200 text-slate-500 shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2">
                            <Activity className="w-3 h-3" />
                          </div>
                          <div className="w-[calc(100%-2.5rem)] md:w-[calc(50%-1.5rem)] p-3 rounded bg-slate-50 border border-slate-100 shadow-sm">
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-xs font-medium text-slate-900 uppercase tracking-wider">{item.type}</span>
                              <span className="text-[10px] text-slate-500">{format(parseISO(item.createdAt), 'HH:mm')}</span>
                            </div>
                            <p className="text-sm text-slate-600">{item.description}</p>
                            {item.relatedName && (
                              <Badge variant="outline" className="mt-2 text-[10px] font-normal">
                                {item.relatedName}
                              </Badge>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </Layout>
  );
}

function StatCard({ title, value, icon: Icon, loading, trend, variant = "default", href }: any) {
  const isDestructive = variant === "destructive";
  const isBlue = variant === "blue";
  
  return (
    <Link href={href}>
      <Card className="hover:border-blue-200 hover:shadow-md transition-all cursor-pointer group">
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm font-medium text-slate-500 group-hover:text-slate-700 transition-colors">{title}</p>
            <div className={`p-2 rounded-lg ${
              isDestructive ? 'bg-red-100 text-red-600' : 
              isBlue ? 'bg-blue-100 text-blue-600' : 
              'bg-slate-100 text-slate-600'
            }`}>
              <Icon className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <h3 className="text-3xl font-bold text-slate-900">
              {loading ? <Skeleton className="h-8 w-16" /> : value ?? 0}
            </h3>
            {trend && (
              <span className="text-xs font-medium text-emerald-600 flex items-center">
                <TrendingUp className="w-3 h-3 mr-1" />
                {trend}
              </span>
            )}
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

function QuickAction({ title, icon: Icon, href }: any) {
  return (
    <Link href={href}>
      <div className="flex flex-col items-center justify-center p-6 bg-white border border-slate-200 rounded-xl hover:border-blue-300 hover:shadow-sm transition-all cursor-pointer group">
        <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mb-3 group-hover:bg-blue-600 group-hover:text-white transition-colors">
          <Icon className="w-6 h-6" />
        </div>
        <span className="text-sm font-medium text-slate-700 group-hover:text-slate-900 text-center">{title}</span>
      </div>
    </Link>
  );
}
