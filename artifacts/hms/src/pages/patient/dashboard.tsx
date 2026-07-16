import { PatientLayout } from "@/components/patient-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import {
  FileText,
  Calendar,
  Receipt,
  MessageCircle,
  ArrowRight,
  HeartPulse,
  Pill,
  FlaskConical,
  Scissors,
  UserRound,
  Phone,
  Stethoscope,
} from "lucide-react";
import { useGetPatientMe, useListPatientAppointments, useListPatientMessages } from "@workspace/api-client-react";

function statusBadge(status: string) {
  const map: Record<string, string> = {
    pending: "bg-yellow-100 text-yellow-800",
    confirmed: "bg-green-100 text-green-800",
    completed: "bg-blue-100 text-blue-800",
    cancelled: "bg-red-100 text-red-800",
    active: "bg-green-100 text-green-800",
  };
  return map[status] ?? "bg-slate-100 text-slate-800";
}

export default function PatientDashboard() {
  const { data: me, isLoading } = useGetPatientMe();
  const { data: appointments } = useListPatientAppointments();
  const { data: messages } = useListPatientMessages();

  const upcomingAppointments = appointments?.filter(
    (a) => a.status === "pending" || a.status === "confirmed",
  ) ?? [];

  const unreadMessages = messages?.filter((m) => m.senderRole === "doctor" && !m.readAt) ?? [];

  if (isLoading) {
    return (
      <PatientLayout title="Dashboard">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
        </div>
      </PatientLayout>
    );
  }

  return (
    <PatientLayout title="Dashboard">
      <div className="space-y-6">
        {/* Welcome */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-700 rounded-xl p-6 text-white">
          <p className="text-blue-200 text-sm font-medium mb-1">Welcome back</p>
          <h2 className="text-2xl font-bold">
            {me?.firstName} {me?.lastName}
          </h2>
          <div className="flex items-center gap-4 mt-3 text-sm text-blue-100">
            {me?.bloodGroup && (
              <span className="flex items-center gap-1">
                <HeartPulse className="w-4 h-4" />
                Blood group: <strong className="text-white ml-1">{me.bloodGroup}</strong>
              </span>
            )}
            <Badge className={`${statusBadge(me?.status ?? "active")} text-xs`}>
              {me?.status ?? "active"}
            </Badge>
          </div>
        </div>

        {/* Assigned Doctor */}
        {me?.assignedDoctorName ? (
          <Card className="border-blue-100 bg-blue-50/50">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
                <Stethoscope className="w-5 h-5 text-blue-600" />
              </div>
              <div className="flex-1">
                <p className="text-xs text-slate-500 font-medium uppercase tracking-wide">Assigned Doctor</p>
                <p className="font-semibold text-slate-800">Dr. {me.assignedDoctorName}</p>
              </div>
              <Button variant="outline" size="sm" asChild>
                <Link href="/patient/messages">
                  <MessageCircle className="w-4 h-4 mr-1" /> Message
                </Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <Card className="border-amber-100 bg-amber-50/50">
            <CardContent className="p-4 flex items-center gap-3">
              <UserRound className="w-8 h-8 text-amber-500 shrink-0" />
              <div>
                <p className="font-medium text-slate-800 text-sm">No doctor assigned yet</p>
                <p className="text-xs text-slate-500">Contact the hospital to get assigned to a doctor.</p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Quick stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: "Upcoming Visits", value: upcomingAppointments.length, icon: Calendar, href: "/patient/appointments", color: "text-blue-600" },
            { label: "Unread Messages", value: unreadMessages.length, icon: MessageCircle, href: "/patient/messages", color: "text-emerald-600" },
          ].map((stat) => (
            <Link key={stat.label} href={stat.href} className="col-span-1">
              <Card className="hover:shadow-md transition-shadow cursor-pointer">
                <CardContent className="p-4 flex items-center gap-3">
                  <stat.icon className={`w-8 h-8 ${stat.color}`} />
                  <div>
                    <p className="text-2xl font-bold text-slate-800">{stat.value}</p>
                    <p className="text-xs text-slate-500">{stat.label}</p>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>

        {/* Quick links */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[
            { title: "My Medical Records", description: "View vitals, prescriptions, lab results & surgeries", icon: FileText, href: "/patient/records", color: "bg-purple-50 text-purple-600 border-purple-100" },
            { title: "Appointments", description: "Request or manage your appointments", icon: Calendar, href: "/patient/appointments", color: "bg-blue-50 text-blue-600 border-blue-100" },
            { title: "Messages", description: "Chat with your assigned doctor", icon: MessageCircle, href: "/patient/messages", color: "bg-emerald-50 text-emerald-600 border-emerald-100" },
            { title: "Billing", description: "View your billing and payment history", icon: Receipt, href: "/patient/billing", color: "bg-orange-50 text-orange-600 border-orange-100" },
          ].map((item) => (
            <Link key={item.href} href={item.href}>
              <Card className={`border ${item.color} hover:shadow-md transition-shadow cursor-pointer`}>
                <CardContent className="p-4 flex items-center gap-4">
                  <item.icon className={`w-8 h-8 ${item.color.split(" ")[1]}`} />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-slate-800">{item.title}</p>
                    <p className="text-xs text-slate-500 truncate">{item.description}</p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>

        {/* Upcoming appointments */}
        {upcomingAppointments.length > 0 && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                <Calendar className="w-4 h-4" />
                Upcoming Appointments
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0 space-y-2">
              {upcomingAppointments.slice(0, 3).map((appt) => (
                <div key={appt.id} className="flex items-center justify-between py-2 border-b last:border-0">
                  <div>
                    <p className="text-sm font-medium text-slate-800">{appt.requestedDate}</p>
                    <p className="text-xs text-slate-500">{appt.reason ?? "General visit"}</p>
                  </div>
                  <Badge className={`text-xs ${statusBadge(appt.status)}`}>{appt.status}</Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        )}
      </div>
    </PatientLayout>
  );
}
