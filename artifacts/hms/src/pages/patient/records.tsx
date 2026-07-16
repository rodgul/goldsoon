import { useState } from "react";
import { PatientLayout } from "@/components/patient-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  HeartPulse,
  Pill,
  FlaskConical,
  Scissors,
  Loader2,
  UserRound,
  Phone,
  Droplet,
  Calendar,
} from "lucide-react";
import {
  useGetPatientRecords,
  useListPatientVitals,
  useListPatientPrescriptions,
  useListPatientLabReports,
  useListPatientSurgeries,
} from "@workspace/api-client-react";

function StatRow({ label, value }: { label: string; value?: string | number | null }) {
  if (!value) return null;
  return (
    <div className="flex justify-between py-1.5 border-b last:border-0 text-sm">
      <span className="text-slate-500">{label}</span>
      <span className="font-medium text-slate-800">{value}</span>
    </div>
  );
}

function statusColor(status: string) {
  const map: Record<string, string> = {
    active: "bg-green-100 text-green-800",
    completed: "bg-blue-100 text-blue-800",
    scheduled: "bg-yellow-100 text-yellow-800",
    cancelled: "bg-red-100 text-red-800",
    pending: "bg-yellow-100 text-yellow-800",
    normal: "bg-green-100 text-green-800",
    abnormal: "bg-red-100 text-red-800",
  };
  return map[status] ?? "bg-slate-100 text-slate-700";
}

export default function PatientRecords() {
  const { data: record, isLoading: loadingRecord } = useGetPatientRecords();
  const { data: vitals, isLoading: loadingVitals } = useListPatientVitals();
  const { data: prescriptions, isLoading: loadingRx } = useListPatientPrescriptions();
  const { data: labs, isLoading: loadingLabs } = useListPatientLabReports();
  const { data: surgeries, isLoading: loadingSurg } = useListPatientSurgeries();

  return (
    <PatientLayout title="My Records">
      <div className="space-y-6">
        {/* Profile summary */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <UserRound className="w-4 h-4 text-blue-600" />
              Patient Profile
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loadingRecord ? (
              <div className="flex justify-center py-4"><Loader2 className="animate-spin w-5 h-5 text-slate-400" /></div>
            ) : record ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8">
                <div>
                  <StatRow label="Full Name" value={`${record.firstName} ${record.lastName}`} />
                  <StatRow label="Date of Birth" value={record.dateOfBirth} />
                  <StatRow label="Gender" value={record.gender} />
                  <StatRow label="Blood Group" value={record.bloodGroup} />
                </div>
                <div>
                  <StatRow label="Phone" value={record.phone} />
                  <StatRow label="Patient Type" value={record.patientType} />
                  <StatRow label="Assigned Doctor" value={record.assignedDoctorName ? `Dr. ${record.assignedDoctorName}` : undefined} />
                  <StatRow label="Status" value={record.status} />
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-400">No profile found.</p>
            )}
          </CardContent>
        </Card>

        {/* Tabs */}
        <Tabs defaultValue="vitals">
          <TabsList className="grid grid-cols-4 w-full max-w-xl">
            <TabsTrigger value="vitals" className="gap-1.5"><HeartPulse className="w-3.5 h-3.5" />Vitals</TabsTrigger>
            <TabsTrigger value="prescriptions" className="gap-1.5"><Pill className="w-3.5 h-3.5" />Rx</TabsTrigger>
            <TabsTrigger value="labs" className="gap-1.5"><FlaskConical className="w-3.5 h-3.5" />Labs</TabsTrigger>
            <TabsTrigger value="surgeries" className="gap-1.5"><Scissors className="w-3.5 h-3.5" />Surgery</TabsTrigger>
          </TabsList>

          <TabsContent value="vitals" className="mt-4">
            {loadingVitals ? (
              <div className="flex justify-center py-8"><Loader2 className="animate-spin w-5 h-5 text-slate-400" /></div>
            ) : !vitals?.length ? (
              <div className="text-center py-12 text-slate-400">No vitals recorded yet.</div>
            ) : (
              <div className="space-y-3">
                {vitals.map((v) => (
                  <Card key={v.id}>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between mb-3">
                        <p className="text-sm font-medium text-slate-700">{new Date(v.recordedAt).toLocaleDateString()}</p>
                        {v.recordedBy && <p className="text-xs text-slate-400">{v.recordedBy}</p>}
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        {v.temperature && <div className="text-center p-2 bg-slate-50 rounded-md"><p className="text-xs text-slate-500">Temp</p><p className="font-bold text-slate-800">{v.temperature}°C</p></div>}
                        {v.pulse && <div className="text-center p-2 bg-slate-50 rounded-md"><p className="text-xs text-slate-500">Pulse</p><p className="font-bold text-slate-800">{v.pulse} bpm</p></div>}
                        {v.systolicBp && v.diastolicBp && <div className="text-center p-2 bg-slate-50 rounded-md"><p className="text-xs text-slate-500">BP</p><p className="font-bold text-slate-800">{v.systolicBp}/{v.diastolicBp}</p></div>}
                        {v.oxygenSaturation && <div className="text-center p-2 bg-slate-50 rounded-md"><p className="text-xs text-slate-500">SpO₂</p><p className="font-bold text-slate-800">{v.oxygenSaturation}%</p></div>}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="prescriptions" className="mt-4">
            {loadingRx ? (
              <div className="flex justify-center py-8"><Loader2 className="animate-spin w-5 h-5 text-slate-400" /></div>
            ) : !prescriptions?.length ? (
              <div className="text-center py-12 text-slate-400">No prescriptions yet.</div>
            ) : (
              <div className="space-y-3">
                {prescriptions.map((rx: any) => (
                  <Card key={rx.id}>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between mb-2">
                        <div>
                          <p className="font-medium text-slate-800 text-sm">{rx.prescribedDate}</p>
                          {rx.doctorName && <p className="text-xs text-slate-400">Dr. {rx.doctorName}</p>}
                        </div>
                        <Badge className={`text-xs ${statusColor(rx.status ?? "active")}`}>{rx.status ?? "active"}</Badge>
                      </div>
                      {Array.isArray(rx.items) && rx.items.length > 0 && (
                        <div className="mt-2 space-y-1">
                          {rx.items.map((item: any, i: number) => (
                            <div key={i} className="text-xs text-slate-600 bg-slate-50 rounded px-2 py-1">
                              <span className="font-medium">{item.medicineName}</span>
                              {" · "}{item.dosage}{" · "}{item.frequency}{" · "}{item.duration}
                            </div>
                          ))}
                        </div>
                      )}
                      {rx.notes && <p className="text-xs text-slate-500 mt-2 italic">{rx.notes}</p>}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="labs" className="mt-4">
            {loadingLabs ? (
              <div className="flex justify-center py-8"><Loader2 className="animate-spin w-5 h-5 text-slate-400" /></div>
            ) : !labs?.length ? (
              <div className="text-center py-12 text-slate-400">No lab reports yet.</div>
            ) : (
              <div className="space-y-3">
                {labs.map((lab: any) => (
                  <Card key={lab.id}>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between mb-1">
                        <p className="font-medium text-slate-800 text-sm">{lab.testType}</p>
                        <Badge className={`text-xs ${statusColor(lab.status ?? "pending")}`}>{lab.status}</Badge>
                      </div>
                      <p className="text-xs text-slate-400 mb-2">{lab.reportDate}{lab.doctorName ? ` · Dr. ${lab.doctorName}` : ""}</p>
                      {lab.result && <p className="text-sm text-slate-700">Result: <span className="font-medium">{lab.result}</span></p>}
                      {lab.remarks && <p className="text-xs text-slate-500 italic mt-1">{lab.remarks}</p>}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="surgeries" className="mt-4">
            {loadingSurg ? (
              <div className="flex justify-center py-8"><Loader2 className="animate-spin w-5 h-5 text-slate-400" /></div>
            ) : !surgeries?.length ? (
              <div className="text-center py-12 text-slate-400">No surgeries on record.</div>
            ) : (
              <div className="space-y-3">
                {surgeries.map((s: any) => (
                  <Card key={s.id}>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between mb-1">
                        <p className="font-medium text-slate-800 text-sm">{s.procedure ?? "Surgery"}</p>
                        <Badge className={`text-xs ${statusColor(s.status)}`}>{s.status}</Badge>
                      </div>
                      <p className="text-xs text-slate-400">{s.scheduledDate}{s.operatingRoom ? ` · Room ${s.operatingRoom}` : ""}</p>
                      {s.diagnosis && <p className="text-xs text-slate-500 mt-1">Diagnosis: {s.diagnosis}</p>}
                      {s.notes && <p className="text-xs text-slate-500 italic mt-1">{s.notes}</p>}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </PatientLayout>
  );
}
