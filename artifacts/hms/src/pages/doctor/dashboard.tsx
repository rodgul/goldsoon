import { useUser } from "@clerk/react";
import { useGetDoctorMe, useListDoctorPatients } from "@workspace/api-client-react";
import { DoctorLayout } from "@/components/doctor-layout";
import { DoctorPendingScreen } from "@/pages/doctor/pending";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Link } from "wouter";
import { Users, HeartPulse, Clock, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";

export default function DoctorDashboard() {
  const { user } = useUser();

  // Fetch the doctor's own record — this also tells us the approval status.
  const { data: doctorProfile, isLoading: profileLoading, error: profileError } = useGetDoctorMe();

  // Fetch assigned patients. The component returns the pending screen before
  // rendering any patient data, so a 403 for non-approved doctors is harmless.
  const { data: patients, isLoading: patientsLoading } = useListDoctorPatients({});

  // Loading state
  if (profileLoading) {
    return (
      <DoctorLayout title="Dashboard">
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
        </div>
      </DoctorLayout>
    );
  }

  // If profile not found or pending/rejected, show the gating screen
  if (
    !doctorProfile ||
    profileError ||
    doctorProfile.approvalStatus === "pending" ||
    doctorProfile.approvalStatus === "rejected"
  ) {
    return <DoctorPendingScreen profile={doctorProfile ?? null} />;
  }

  const inpatients = patients?.filter((p) => p.status === "active" && p.patientType === "inpatient").length ?? 0;
  const outpatients = patients?.filter((p) => p.status === "active" && p.patientType === "outpatient").length ?? 0;
  const total = patients?.length ?? 0;

  return (
    <DoctorLayout title="Dashboard">
      <div className="space-y-6">
        {/* Welcome */}
        <div>
          <h2 className="text-2xl font-bold text-slate-900">
            Good day, Dr. {user?.firstName} {user?.lastName}
          </h2>
          <p className="text-slate-500 mt-1">
            {doctorProfile.specialization
              ? `${doctorProfile.specialization} · `
              : ""}
            Here's an overview of your assigned patients.
          </p>
        </div>

        {/* Stats cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Assigned Patients</CardTitle>
              <Users className="w-4 h-4 text-slate-400" />
            </CardHeader>
            <CardContent>
              {patientsLoading ? (
                <Skeleton className="h-8 w-12" />
              ) : (
                <div className="text-3xl font-bold text-slate-900">{total}</div>
              )}
              <p className="text-xs text-slate-400 mt-1">total on record</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Inpatients</CardTitle>
              <HeartPulse className="w-4 h-4 text-blue-500" />
            </CardHeader>
            <CardContent>
              {patientsLoading ? (
                <Skeleton className="h-8 w-12" />
              ) : (
                <div className="text-3xl font-bold text-slate-900">{inpatients}</div>
              )}
              <p className="text-xs text-slate-400 mt-1">currently admitted</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Outpatients</CardTitle>
              <Clock className="w-4 h-4 text-emerald-500" />
            </CardHeader>
            <CardContent>
              {patientsLoading ? (
                <Skeleton className="h-8 w-12" />
              ) : (
                <div className="text-3xl font-bold text-slate-900">{outpatients}</div>
              )}
              <p className="text-xs text-slate-400 mt-1">active outpatients</p>
            </CardContent>
          </Card>
        </div>

        {/* Recent patients */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base font-semibold">Recent Patients</CardTitle>
            <Link href="/doctor/patients">
              <span className="text-sm text-blue-600 hover:text-blue-700 font-medium">View all →</span>
            </Link>
          </CardHeader>
          <CardContent>
            {patientsLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <Skeleton className="w-9 h-9 rounded-full" />
                    <div className="space-y-1 flex-1">
                      <Skeleton className="h-4 w-32" />
                      <Skeleton className="h-3 w-24" />
                    </div>
                  </div>
                ))}
              </div>
            ) : patients?.length === 0 ? (
              <div className="text-center py-10 text-slate-500">
                <Users className="w-8 h-8 text-slate-300 mx-auto mb-3" />
                <p className="text-sm">No patients assigned yet.</p>
                <p className="text-xs text-slate-400 mt-1">
                  An Admin assigns patients to doctors from the Patients module.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {patients?.slice(0, 6).map((p) => (
                  <Link key={p.id} href={`/doctor/patients/${p.id}`}>
                    <div className="flex items-center justify-between py-3 hover:bg-slate-50 -mx-2 px-2 rounded-lg cursor-pointer transition-colors">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-blue-50 flex items-center justify-center text-blue-700 font-semibold text-sm">
                          {p.firstName.charAt(0)}{p.lastName.charAt(0)}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-slate-900">
                            {p.firstName} {p.lastName}
                          </p>
                          <p className="text-xs text-slate-400">
                            {p.disease ?? "No diagnosis"} · {p.patientType}
                          </p>
                        </div>
                      </div>
                      <Badge
                        variant="outline"
                        className={
                          p.status === "active"
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                            : "border-slate-200 text-slate-500"
                        }
                      >
                        {p.status}
                      </Badge>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Doctor info card */}
        <Card className="bg-emerald-50 border-emerald-100">
          <CardContent className="pt-5">
            <div className="flex items-start gap-4">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-semibold text-emerald-900 mb-1">Account approved</p>
                <p className="text-xs text-emerald-700">
                  {doctorProfile.licenseNumber && `License: ${doctorProfile.licenseNumber} · `}
                  Joined{" "}
                  {new Date(doctorProfile.joiningDate).toLocaleDateString("en-US", {
                    month: "long",
                    day: "numeric",
                    year: "numeric",
                  })}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </DoctorLayout>
  );
}
