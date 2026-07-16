import { useState } from "react";
import { DoctorLayout } from "@/components/doctor-layout";
import { useListDoctorPatients } from "@workspace/api-client-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent } from "@/components/ui/card";
import { Link } from "wouter";
import { Search, Users, ChevronRight, HeartPulse } from "lucide-react";

export default function DoctorPatients() {
  const [search, setSearch] = useState("");

  const { data: patients, isLoading } = useListDoctorPatients({
    search: search || undefined,
  });

  return (
    <DoctorLayout title="My Patients">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">My Patients</h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Patients currently assigned to you.
            </p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input
              className="pl-9"
              placeholder="Search by name or phone…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <Card key={i}>
                <CardContent className="py-4">
                  <div className="flex items-center gap-4">
                    <Skeleton className="w-11 h-11 rounded-full" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-4 w-40" />
                      <Skeleton className="h-3 w-56" />
                    </div>
                    <Skeleton className="h-6 w-16 rounded-full" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : patients?.length === 0 ? (
          <div className="text-center py-20 bg-white border border-slate-200 rounded-2xl">
            <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Users className="w-7 h-7 text-slate-300" />
            </div>
            <h3 className="text-base font-medium text-slate-900 mb-1">
              {search ? "No patients found" : "No patients assigned"}
            </h3>
            <p className="text-sm text-slate-400">
              {search
                ? "Try a different search term."
                : "An admin will assign patients to you from the Patients module."}
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {patients?.map((patient) => (
              <Link key={patient.id} href={`/doctor/patients/${patient.id}`}>
                <Card className="hover:shadow-sm hover:border-slate-300 transition-all cursor-pointer">
                  <CardContent className="py-4">
                    <div className="flex items-center gap-4">
                      <div className="w-11 h-11 rounded-full bg-blue-50 flex items-center justify-center text-blue-700 font-semibold">
                        {patient.firstName.charAt(0)}{patient.lastName.charAt(0)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-slate-900 truncate">
                          {patient.firstName} {patient.lastName}
                        </p>
                        <div className="flex items-center gap-3 mt-0.5">
                          {patient.age && (
                            <span className="text-xs text-slate-400">{patient.age} yrs</span>
                          )}
                          {patient.bloodGroup && (
                            <span className="text-xs text-slate-400 flex items-center gap-1">
                              <HeartPulse className="w-3 h-3" />
                              {patient.bloodGroup}
                            </span>
                          )}
                          {patient.disease && (
                            <span className="text-xs text-slate-500 truncate">{patient.disease}</span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Badge
                          variant="outline"
                          className={
                            patient.patientType === "inpatient"
                              ? "border-blue-200 bg-blue-50 text-blue-700"
                              : "border-slate-200 text-slate-500"
                          }
                        >
                          {patient.patientType}
                        </Badge>
                        <Badge
                          variant="outline"
                          className={
                            patient.status === "active"
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                              : "border-slate-200 text-slate-500"
                          }
                        >
                          {patient.status}
                        </Badge>
                        <ChevronRight className="w-4 h-4 text-slate-300" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </DoctorLayout>
  );
}
