import { useState } from "react";
import { PatientLayout } from "@/components/patient-layout";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Calendar, Plus, Loader2, X, Stethoscope, AlertCircle } from "lucide-react";
import {
  useListPatientAppointments,
  useCreatePatientAppointment,
  useCancelPatientAppointment,
  useGetPatientMe,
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

function statusIcon(status: string) {
  const map: Record<string, string> = {
    pending: "⏳",
    confirmed: "✅",
    completed: "🏁",
    cancelled: "❌",
  };
  return map[status] ?? "";
}

export default function PatientAppointments() {
  const { data: me } = useGetPatientMe();
  const { data: appointments, isLoading } = useListPatientAppointments();
  const create = useCreatePatientAppointment();
  const cancel = useCancelPatientAppointment();
  const { toast } = useToast();

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ requestedDate: "", reason: "" });

  const hasDoctor = !!me?.assignedDoctorId;
  const doctorName = me?.assignedDoctorName;

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!form.requestedDate) { toast({ title: "Please select a date", variant: "destructive" }); return; }
    try {
      await create.mutateAsync({ data: { requestedDate: form.requestedDate, reason: form.reason || undefined } });
      toast({ title: "Appointment requested", description: `Request sent to Dr. ${doctorName ?? "your doctor"}.` });
      setOpen(false);
      setForm({ requestedDate: "", reason: "" });
    } catch (err: any) {
      toast({ title: "Failed to request appointment", description: err?.message, variant: "destructive" });
    }
  }

  async function handleCancel(id: number) {
    if (!confirm("Cancel this appointment?")) return;
    try {
      await cancel.mutateAsync({ id });
      toast({ title: "Appointment cancelled" });
    } catch (err: any) {
      toast({ title: "Failed to cancel", description: err?.message, variant: "destructive" });
    }
  }

  const active = appointments?.filter((a) => a.status === "pending" || a.status === "confirmed") ?? [];
  const past = appointments?.filter((a) => a.status === "completed" || a.status === "cancelled") ?? [];

  return (
    <PatientLayout title="Appointments">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-800">My Appointments</h2>
            <p className="text-sm text-slate-500">Request and manage your appointments.</p>
          </div>
          {hasDoctor && (
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button className="bg-blue-600 hover:bg-blue-700 gap-2">
                  <Plus className="w-4 h-4" />
                  Request Appointment
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Request an Appointment</DialogTitle>
                </DialogHeader>

                {/* Show assigned doctor prominently */}
                <div className="flex items-center gap-3 p-3 bg-emerald-50 rounded-lg border border-emerald-200">
                  <div className="w-9 h-9 rounded-full bg-emerald-100 flex items-center justify-center shrink-0">
                    <Stethoscope className="w-4 h-4 text-emerald-600" />
                  </div>
                  <div>
                    <p className="text-xs text-emerald-600 font-medium uppercase tracking-wide">Assigned Doctor</p>
                    <p className="font-semibold text-slate-800">Dr. {doctorName ?? "Your Doctor"}</p>
                  </div>
                </div>

                <form onSubmit={handleCreate} className="space-y-4 pt-1">
                  <div className="space-y-1.5">
                    <Label htmlFor="date">Preferred Date *</Label>
                    <Input
                      id="date"
                      type="date"
                      value={form.requestedDate}
                      onChange={(e) => setForm((f) => ({ ...f, requestedDate: e.target.value }))}
                      min={new Date().toISOString().split("T")[0]}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="reason">Reason (optional)</Label>
                    <Textarea
                      id="reason"
                      value={form.reason}
                      onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))}
                      placeholder="Describe your symptoms or reason for the visit…"
                      rows={3}
                    />
                  </div>
                  <div className="flex gap-2 pt-2">
                    <Button type="submit" disabled={create.isPending} className="flex-1 bg-blue-600 hover:bg-blue-700">
                      {create.isPending ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Requesting…</> : "Request Appointment"}
                    </Button>
                    <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          )}
        </div>

        {/* No doctor assigned — show prominent notice */}
        {!hasDoctor && !isLoading && (
          <Card className="border-amber-200 bg-amber-50">
            <CardContent className="p-4 flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-amber-800">No doctor assigned yet</p>
                <p className="text-sm text-amber-700 mt-0.5">
                  You need an assigned doctor to request appointments. Please contact the hospital administration.
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Assigned doctor banner (when has doctor but no appointments yet) */}
        {hasDoctor && (
          <div className="flex items-center gap-2 text-sm text-slate-600 bg-slate-50 rounded-lg px-4 py-2.5 border border-slate-200">
            <Stethoscope className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Your assigned doctor: <strong className="text-slate-800">Dr. {doctorName ?? "—"}</strong></span>
          </div>
        )}

        {isLoading ? (
          <div className="flex justify-center py-12"><Loader2 className="animate-spin w-6 h-6 text-slate-400" /></div>
        ) : (
          <>
            {active.length > 0 && (
              <section>
                <h3 className="text-sm font-semibold text-slate-600 uppercase tracking-wide mb-3">Upcoming & Pending</h3>
                <div className="space-y-3">
                  {active.map((appt) => (
                    <Card key={appt.id}>
                      <CardContent className="p-4 flex items-center gap-4">
                        <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
                          <Calendar className="w-5 h-5 text-blue-600" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="font-medium text-slate-800">{appt.requestedDate}</p>
                            <Badge className={`text-xs ${statusColor(appt.status)}`}>
                              {statusIcon(appt.status)} {appt.status}
                            </Badge>
                          </div>
                          {appt.doctorName && <p className="text-xs text-slate-500">Dr. {appt.doctorName}</p>}
                          {appt.reason && <p className="text-xs text-slate-500 mt-0.5">{appt.reason}</p>}
                          {appt.notes && <p className="text-xs text-blue-600 mt-0.5 italic">Note: {appt.notes}</p>}
                        </div>
                        {appt.status !== "completed" && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-red-500 hover:text-red-600 hover:bg-red-50 shrink-0"
                            onClick={() => handleCancel(appt.id)}
                          >
                            <X className="w-4 h-4" />
                          </Button>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </section>
            )}

            {past.length > 0 && (
              <section>
                <h3 className="text-sm font-semibold text-slate-600 uppercase tracking-wide mb-3">Past Appointments</h3>
                <div className="space-y-2">
                  {past.map((appt) => (
                    <Card key={appt.id} className="opacity-70">
                      <CardContent className="p-3 flex items-center gap-3">
                        <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
                        <div className="flex-1">
                          <p className="text-sm text-slate-700">{appt.requestedDate}{appt.reason ? ` — ${appt.reason}` : ""}</p>
                          {appt.doctorName && <p className="text-xs text-slate-500">Dr. {appt.doctorName}</p>}
                        </div>
                        <Badge className={`text-xs ${statusColor(appt.status)}`}>{appt.status}</Badge>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </section>
            )}

            {hasDoctor && !appointments?.length && (
              <div className="text-center py-16">
                <Calendar className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <p className="text-slate-500 font-medium">No appointments yet</p>
                <p className="text-sm text-slate-400 mt-1">Request your first appointment using the button above.</p>
              </div>
            )}
          </>
        )}
      </div>
    </PatientLayout>
  );
}
