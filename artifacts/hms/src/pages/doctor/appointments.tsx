import { DoctorLayout } from "@/components/doctor-layout";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar, Loader2, CheckCircle, XCircle, Flag } from "lucide-react";
import {
  useListDoctorAppointments,
  useUpdateDoctorAppointment,
} from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";

function statusColor(status: string) {
  const map: Record<string, string> = {
    pending: "bg-yellow-100 text-yellow-800",
    confirmed: "bg-green-100 text-green-800",
    completed: "bg-blue-100 text-blue-800",
    cancelled: "bg-red-100 text-red-800",
  };
  return map[status] ?? "bg-slate-100 text-slate-700";
}

export default function DoctorAppointments() {
  const { data: appointments, isLoading } = useListDoctorAppointments();
  const update = useUpdateDoctorAppointment();
  const { toast } = useToast();

  async function handleStatus(id: number, status: "confirmed" | "completed" | "cancelled") {
    try {
      await update.mutateAsync({ id, data: { status } });
      toast({ title: `Appointment marked as ${status}` });
    } catch (err: any) {
      toast({ title: "Failed to update", description: err?.message, variant: "destructive" });
    }
  }

  const pending = appointments?.filter((a) => a.status === "pending") ?? [];
  const confirmed = appointments?.filter((a) => a.status === "confirmed") ?? [];
  const past = appointments?.filter((a) => a.status === "completed" || a.status === "cancelled") ?? [];

  return (
    <DoctorLayout title="Appointments">
      <div className="space-y-6">
        <div>
          <h2 className="text-lg font-semibold text-slate-800">Patient Appointments</h2>
          <p className="text-sm text-slate-500">Review and manage appointment requests from your patients.</p>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-12"><Loader2 className="animate-spin w-6 h-6 text-slate-400" /></div>
        ) : (
          <>
            {pending.length > 0 && (
              <section>
                <h3 className="text-sm font-semibold text-slate-600 uppercase tracking-wide mb-3">
                  Pending Requests ({pending.length})
                </h3>
                <div className="space-y-3">
                  {pending.map((appt) => (
                    <Card key={appt.id} className="border-yellow-200">
                      <CardContent className="p-4">
                        <div className="flex items-start gap-4">
                          <div className="w-10 h-10 rounded-full bg-yellow-100 flex items-center justify-center shrink-0">
                            <Calendar className="w-5 h-5 text-yellow-600" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <p className="font-semibold text-slate-800">{appt.patientName ?? "Unknown patient"}</p>
                              <Badge className={`text-xs ${statusColor(appt.status)}`}>{appt.status}</Badge>
                            </div>
                            <p className="text-sm text-slate-600 mt-0.5">Requested: <strong>{appt.requestedDate}</strong></p>
                            {appt.reason && <p className="text-sm text-slate-500 mt-1">Reason: {appt.reason}</p>}
                          </div>
                          <div className="flex gap-2 shrink-0">
                            <Button
                              size="sm"
                              className="bg-emerald-600 hover:bg-emerald-700 gap-1"
                              onClick={() => handleStatus(appt.id, "confirmed")}
                              disabled={update.isPending}
                            >
                              <CheckCircle className="w-3.5 h-3.5" />
                              Confirm
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="text-red-600 border-red-200 hover:bg-red-50 gap-1"
                              onClick={() => handleStatus(appt.id, "cancelled")}
                              disabled={update.isPending}
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              Decline
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </section>
            )}

            {confirmed.length > 0 && (
              <section>
                <h3 className="text-sm font-semibold text-slate-600 uppercase tracking-wide mb-3">
                  Confirmed ({confirmed.length})
                </h3>
                <div className="space-y-3">
                  {confirmed.map((appt) => (
                    <Card key={appt.id} className="border-green-200">
                      <CardContent className="p-4 flex items-center gap-4">
                        <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center shrink-0">
                          <Calendar className="w-5 h-5 text-green-600" />
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <p className="font-semibold text-slate-800">{appt.patientName ?? "Patient"}</p>
                            <Badge className={`text-xs ${statusColor(appt.status)}`}>{appt.status}</Badge>
                          </div>
                          <p className="text-sm text-slate-500">{appt.requestedDate}{appt.reason ? ` — ${appt.reason}` : ""}</p>
                          {appt.notes && <p className="text-xs text-slate-400 italic mt-0.5">{appt.notes}</p>}
                        </div>
                        <Button
                          size="sm"
                          className="bg-blue-600 hover:bg-blue-700 gap-1 shrink-0"
                          onClick={() => handleStatus(appt.id, "completed")}
                          disabled={update.isPending}
                        >
                          <Flag className="w-3.5 h-3.5" />
                          Complete
                        </Button>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </section>
            )}

            {past.length > 0 && (
              <section>
                <h3 className="text-sm font-semibold text-slate-600 uppercase tracking-wide mb-3">Past</h3>
                <div className="space-y-2">
                  {past.map((appt) => (
                    <Card key={appt.id} className="opacity-70">
                      <CardContent className="p-3 flex items-center gap-3">
                        <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
                        <div className="flex-1">
                          <p className="text-sm text-slate-700">
                            {appt.patientName ?? "Patient"} · {appt.requestedDate}
                            {appt.reason ? ` — ${appt.reason}` : ""}
                          </p>
                        </div>
                        <Badge className={`text-xs ${statusColor(appt.status)}`}>{appt.status}</Badge>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </section>
            )}

            {!appointments?.length && (
              <div className="text-center py-16">
                <Calendar className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <p className="text-slate-500 font-medium">No appointments yet</p>
                <p className="text-sm text-slate-400 mt-1">Patient appointment requests will appear here.</p>
              </div>
            )}
          </>
        )}
      </div>
    </DoctorLayout>
  );
}
