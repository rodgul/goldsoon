import { useState } from "react";
import { DoctorLayout } from "@/components/doctor-layout";
import { useParams, Link } from "wouter";
import {
  useGetDoctorPatient,
  useListDoctorPatientVitals,
  useListDoctorPatientPrescriptions,
  useListDoctorPatientLabReports,
  useListDoctorPatientSurgeries,
  useCreateDoctorPatientVital,
  getListDoctorPatientVitalsQueryKey,
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import {
  ArrowLeft, User, Activity, FileText, Microscope, Stethoscope,
  HeartPulse, Thermometer, Plus,
} from "lucide-react";

const vitalSchema = z.object({
  temperature: z.coerce.number().optional(),
  pulse: z.coerce.number().int().optional(),
  systolicBp: z.coerce.number().int().optional(),
  diastolicBp: z.coerce.number().int().optional(),
  respiration: z.coerce.number().int().optional(),
  weight: z.coerce.number().optional(),
  height: z.coerce.number().optional(),
  oxygenSaturation: z.coerce.number().optional(),
  bloodSugar: z.coerce.number().optional(),
  recordedAt: z.string().min(1, "Date/time required"),
});

type VitalFormValues = z.infer<typeof vitalSchema>;

export default function DoctorPatientDetail() {
  const { id } = useParams<{ id: string }>();
  const patientId = parseInt(id ?? "0", 10);
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [isVitalDialogOpen, setIsVitalDialogOpen] = useState(false);

  const { data: patient, isLoading: patientLoading } = useGetDoctorPatient(patientId);
  const { data: vitals, isLoading: vitalsLoading } = useListDoctorPatientVitals(patientId);
  const { data: prescriptions, isLoading: prescriptionsLoading } = useListDoctorPatientPrescriptions(patientId);
  const { data: labReports, isLoading: labLoading } = useListDoctorPatientLabReports(patientId);
  const { data: surgeries, isLoading: surgeriesLoading } = useListDoctorPatientSurgeries(patientId);
  const createVital = useCreateDoctorPatientVital();

  const vitalForm = useForm<VitalFormValues>({
    resolver: zodResolver(vitalSchema),
    defaultValues: {
      recordedAt: new Date().toISOString().slice(0, 16),
    },
  });

  const onAddVital = (data: VitalFormValues) => {
    createVital.mutate(
      {
        patientId,
        data: { ...data, recordedAt: new Date(data.recordedAt).toISOString() },
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListDoctorPatientVitalsQueryKey(patientId) });
          setIsVitalDialogOpen(false);
          vitalForm.reset({ recordedAt: new Date().toISOString().slice(0, 16) });
          toast({ title: "Vitals recorded", description: "Vital signs saved successfully." });
        },
        onError: () => {
          toast({ title: "Error", description: "Failed to record vitals.", variant: "destructive" });
        },
      },
    );
  };

  if (patientLoading) {
    return (
      <DoctorLayout title="Patient">
        <div className="space-y-4">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-32 w-full rounded-xl" />
          <Skeleton className="h-64 w-full rounded-xl" />
        </div>
      </DoctorLayout>
    );
  }

  if (!patient) {
    return (
      <DoctorLayout title="Patient Not Found">
        <div className="text-center py-20">
          <p className="text-slate-500 mb-4">Patient not found or not assigned to you.</p>
          <Link href="/doctor/patients">
            <Button variant="outline">← Back to my patients</Button>
          </Link>
        </div>
      </DoctorLayout>
    );
  }

  return (
    <DoctorLayout title={`${patient.firstName} ${patient.lastName}`}>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-start gap-4">
          <Link href="/doctor/patients">
            <Button variant="ghost" size="icon" className="text-slate-500 hover:text-slate-900 mt-1">
              <ArrowLeft className="w-5 h-5" />
            </Button>
          </Link>
          <div className="flex-1">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="w-14 h-14 rounded-full bg-blue-50 flex items-center justify-center text-blue-700 font-bold text-xl">
                {patient.firstName.charAt(0)}{patient.lastName.charAt(0)}
              </div>
              <div>
                <h2 className="text-2xl font-bold text-slate-900">
                  {patient.firstName} {patient.lastName}
                </h2>
                <div className="flex flex-wrap items-center gap-2 mt-1">
                  {patient.age && <span className="text-sm text-slate-500">{patient.age} yrs</span>}
                  {patient.gender && <span className="text-sm text-slate-400">·</span>}
                  {patient.gender && <span className="text-sm text-slate-500">{patient.gender}</span>}
                  {patient.bloodGroup && (
                    <>
                      <span className="text-sm text-slate-400">·</span>
                      <Badge variant="outline" className="text-xs border-red-200 text-red-600 bg-red-50">
                        {patient.bloodGroup}
                      </Badge>
                    </>
                  )}
                  <Badge
                    variant="outline"
                    className={
                      patient.status === "active"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700 text-xs"
                        : "border-slate-200 text-slate-500 text-xs"
                    }
                  >
                    {patient.status}
                  </Badge>
                  <Badge
                    variant="outline"
                    className="text-xs border-blue-200 bg-blue-50 text-blue-700"
                  >
                    {patient.patientType}
                  </Badge>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Patient info card */}
        <Card>
          <CardContent className="pt-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
              {patient.disease && (
                <div>
                  <p className="text-xs font-medium text-slate-400 mb-0.5">Diagnosis</p>
                  <p className="text-slate-700 font-medium">{patient.disease}</p>
                </div>
              )}
              <div>
                <p className="text-xs font-medium text-slate-400 mb-0.5">Admission</p>
                <p className="text-slate-700">{new Date(patient.admissionDate).toLocaleDateString()}</p>
              </div>
              {patient.phone && (
                <div>
                  <p className="text-xs font-medium text-slate-400 mb-0.5">Phone</p>
                  <p className="text-slate-700">{patient.phone}</p>
                </div>
              )}
              {patient.emergencyContact && (
                <div>
                  <p className="text-xs font-medium text-slate-400 mb-0.5">Emergency contact</p>
                  <p className="text-slate-700">{patient.emergencyContact}</p>
                </div>
              )}
            </div>
            {patient.notes && (
              <div className="mt-4 pt-4 border-t border-slate-100">
                <p className="text-xs font-medium text-slate-400 mb-1">Notes</p>
                <p className="text-sm text-slate-600">{patient.notes}</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Tabs */}
        <Tabs defaultValue="vitals">
          <TabsList className="bg-slate-100 p-1 rounded-lg">
            <TabsTrigger value="vitals" className="py-2 data-[state=active]:bg-white data-[state=active]:text-blue-600 data-[state=active]:shadow-sm">
              <Activity className="w-4 h-4 mr-2" /> Vitals
            </TabsTrigger>
            <TabsTrigger value="prescriptions" className="py-2 data-[state=active]:bg-white data-[state=active]:text-blue-600 data-[state=active]:shadow-sm">
              <FileText className="w-4 h-4 mr-2" /> Prescriptions
            </TabsTrigger>
            <TabsTrigger value="lab" className="py-2 data-[state=active]:bg-white data-[state=active]:text-blue-600 data-[state=active]:shadow-sm">
              <Microscope className="w-4 h-4 mr-2" /> Lab Reports
            </TabsTrigger>
            <TabsTrigger value="surgeries" className="py-2 data-[state=active]:bg-white data-[state=active]:text-blue-600 data-[state=active]:shadow-sm">
              <Stethoscope className="w-4 h-4 mr-2" /> Surgeries
            </TabsTrigger>
          </TabsList>

          {/* Vitals */}
          <TabsContent value="vitals" className="mt-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Vitals History</CardTitle>
                  <CardDescription>Recent measurements and monitoring</CardDescription>
                </div>
                <Dialog open={isVitalDialogOpen} onOpenChange={setIsVitalDialogOpen}>
                  <DialogTrigger asChild>
                    <Button size="sm" className="bg-blue-600 hover:bg-blue-700">
                      <Plus className="w-4 h-4 mr-1" /> Record Vitals
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader><DialogTitle>Record Patient Vitals</DialogTitle></DialogHeader>
                    <Form {...vitalForm}>
                      <form onSubmit={vitalForm.handleSubmit(onAddVital)} className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                          <FormField control={vitalForm.control} name="temperature" render={({ field }) => (
                            <FormItem><FormLabel>Temperature (°C)</FormLabel><FormControl><Input type="number" step="0.1" {...field} /></FormControl></FormItem>
                          )} />
                          <FormField control={vitalForm.control} name="pulse" render={({ field }) => (
                            <FormItem><FormLabel>Pulse (bpm)</FormLabel><FormControl><Input type="number" {...field} /></FormControl></FormItem>
                          )} />
                          <FormField control={vitalForm.control} name="systolicBp" render={({ field }) => (
                            <FormItem><FormLabel>Systolic BP</FormLabel><FormControl><Input type="number" {...field} /></FormControl></FormItem>
                          )} />
                          <FormField control={vitalForm.control} name="diastolicBp" render={({ field }) => (
                            <FormItem><FormLabel>Diastolic BP</FormLabel><FormControl><Input type="number" {...field} /></FormControl></FormItem>
                          )} />
                          <FormField control={vitalForm.control} name="weight" render={({ field }) => (
                            <FormItem><FormLabel>Weight (kg)</FormLabel><FormControl><Input type="number" step="0.1" {...field} /></FormControl></FormItem>
                          )} />
                          <FormField control={vitalForm.control} name="height" render={({ field }) => (
                            <FormItem><FormLabel>Height (cm)</FormLabel><FormControl><Input type="number" step="0.1" {...field} /></FormControl></FormItem>
                          )} />
                          <FormField control={vitalForm.control} name="oxygenSaturation" render={({ field }) => (
                            <FormItem><FormLabel>O₂ Saturation (%)</FormLabel><FormControl><Input type="number" step="0.1" {...field} /></FormControl></FormItem>
                          )} />
                          <FormField control={vitalForm.control} name="bloodSugar" render={({ field }) => (
                            <FormItem><FormLabel>Blood Sugar (mg/dL)</FormLabel><FormControl><Input type="number" step="0.1" {...field} /></FormControl></FormItem>
                          )} />
                        </div>
                        <FormField control={vitalForm.control} name="recordedAt" render={({ field }) => (
                          <FormItem><FormLabel>Recorded at</FormLabel><FormControl><Input type="datetime-local" {...field} /></FormControl><FormMessage /></FormItem>
                        )} />
                        <div className="flex justify-end gap-2 pt-2">
                          <Button type="button" variant="outline" onClick={() => setIsVitalDialogOpen(false)}>Cancel</Button>
                          <Button type="submit" disabled={createVital.isPending} className="bg-blue-600 hover:bg-blue-700">
                            {createVital.isPending ? "Saving…" : "Save Vitals"}
                          </Button>
                        </div>
                      </form>
                    </Form>
                  </DialogContent>
                </Dialog>
              </CardHeader>
              <CardContent>
                {vitalsLoading ? (
                  <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
                ) : vitals?.length === 0 ? (
                  <div className="text-center py-10 text-slate-400">
                    <Thermometer className="w-8 h-8 mx-auto mb-2 text-slate-200" />
                    <p className="text-sm">No vitals recorded yet.</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-slate-100 text-left">
                          <th className="pb-2 text-xs font-medium text-slate-400">Date</th>
                          <th className="pb-2 text-xs font-medium text-slate-400">Temp</th>
                          <th className="pb-2 text-xs font-medium text-slate-400">Pulse</th>
                          <th className="pb-2 text-xs font-medium text-slate-400">BP</th>
                          <th className="pb-2 text-xs font-medium text-slate-400">SpO₂</th>
                          <th className="pb-2 text-xs font-medium text-slate-400">Weight</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-50">
                        {vitals?.map((v) => (
                          <tr key={v.id} className="hover:bg-slate-50">
                            <td className="py-3 text-slate-600">{new Date(v.recordedAt).toLocaleDateString()}</td>
                            <td className="py-3 text-slate-700">{v.temperature ? `${v.temperature}°C` : "—"}</td>
                            <td className="py-3 text-slate-700">{v.pulse ? `${v.pulse} bpm` : "—"}</td>
                            <td className="py-3 text-slate-700">
                              {v.systolicBp && v.diastolicBp ? `${v.systolicBp}/${v.diastolicBp}` : "—"}
                            </td>
                            <td className="py-3 text-slate-700">{v.oxygenSaturation ? `${v.oxygenSaturation}%` : "—"}</td>
                            <td className="py-3 text-slate-700">{v.weight ? `${v.weight} kg` : "—"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Prescriptions */}
          <TabsContent value="prescriptions" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Prescriptions</CardTitle>
                <CardDescription>Medication history for this patient</CardDescription>
              </CardHeader>
              <CardContent>
                {prescriptionsLoading ? (
                  <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}</div>
                ) : prescriptions?.length === 0 ? (
                  <div className="text-center py-10 text-slate-400">
                    <FileText className="w-8 h-8 mx-auto mb-2 text-slate-200" />
                    <p className="text-sm">No prescriptions yet.</p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {prescriptions?.map((rx) => (
                      <div key={rx.id} className="py-4">
                        <div className="flex items-start justify-between mb-2">
                          <div>
                            <p className="text-sm font-medium text-slate-900">
                              {new Date(rx.prescribedDate).toLocaleDateString()}
                            </p>
                            <p className="text-xs text-slate-400">{rx.doctorName}</p>
                          </div>
                          <Badge
                            variant="outline"
                            className={
                              rx.status === "active"
                                ? "border-emerald-200 bg-emerald-50 text-emerald-700 text-xs"
                                : "border-slate-200 text-slate-500 text-xs"
                            }
                          >
                            {rx.status}
                          </Badge>
                        </div>
                        {rx.items && rx.items.length > 0 && (
                          <div className="ml-1 space-y-1">
                            {(rx.items as Array<{ medicineName: string; dosage: string; frequency: string; duration: string }>).map((item, idx) => (
                              <p key={idx} className="text-xs text-slate-600">
                                <span className="font-medium">{item.medicineName}</span>{" "}
                                — {item.dosage}, {item.frequency}, {item.duration}
                              </p>
                            ))}
                          </div>
                        )}
                        {rx.notes && <p className="text-xs text-slate-400 mt-1 italic">{rx.notes}</p>}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Lab Reports */}
          <TabsContent value="lab" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Lab Reports</CardTitle>
                <CardDescription>Diagnostic test results</CardDescription>
              </CardHeader>
              <CardContent>
                {labLoading ? (
                  <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
                ) : labReports?.length === 0 ? (
                  <div className="text-center py-10 text-slate-400">
                    <Microscope className="w-8 h-8 mx-auto mb-2 text-slate-200" />
                    <p className="text-sm">No lab reports yet.</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-slate-100 text-left">
                          <th className="pb-2 text-xs font-medium text-slate-400">Test</th>
                          <th className="pb-2 text-xs font-medium text-slate-400">Date</th>
                          <th className="pb-2 text-xs font-medium text-slate-400">Result</th>
                          <th className="pb-2 text-xs font-medium text-slate-400">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-50">
                        {labReports?.map((report) => (
                          <tr key={report.id} className="hover:bg-slate-50">
                            <td className="py-3 font-medium text-slate-900">{report.testType}</td>
                            <td className="py-3 text-slate-600">{new Date(report.reportDate).toLocaleDateString()}</td>
                            <td className="py-3 text-slate-600 max-w-xs truncate">{report.result ?? "—"}</td>
                            <td className="py-3">
                              <Badge
                                variant="outline"
                                className={
                                  report.status === "completed"
                                    ? "border-emerald-200 bg-emerald-50 text-emerald-700 text-xs"
                                    : report.status === "pending"
                                    ? "border-amber-200 bg-amber-50 text-amber-700 text-xs"
                                    : "border-slate-200 text-slate-500 text-xs"
                                }
                              >
                                {report.status}
                              </Badge>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Surgeries */}
          <TabsContent value="surgeries" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Surgeries</CardTitle>
                <CardDescription>Surgical procedures for this patient</CardDescription>
              </CardHeader>
              <CardContent>
                {surgeriesLoading ? (
                  <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
                ) : surgeries?.length === 0 ? (
                  <div className="text-center py-10 text-slate-400">
                    <Stethoscope className="w-8 h-8 mx-auto mb-2 text-slate-200" />
                    <p className="text-sm">No surgeries on record.</p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {surgeries?.map((surgery) => (
                      <div key={surgery.id} className="py-4 flex items-start justify-between">
                        <div>
                          <p className="text-sm font-medium text-slate-900">
                            {surgery.procedure ?? "Procedure not specified"}
                          </p>
                          <p className="text-xs text-slate-400 mt-0.5">
                            {new Date(surgery.scheduledDate).toLocaleDateString()}
                            {surgery.operatingRoom && ` · OR ${surgery.operatingRoom}`}
                          </p>
                          {surgery.diagnosis && (
                            <p className="text-xs text-slate-500 mt-0.5">{surgery.diagnosis}</p>
                          )}
                        </div>
                        <Badge
                          variant="outline"
                          className={
                            surgery.status === "completed"
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700 text-xs"
                              : surgery.status === "scheduled"
                              ? "border-blue-200 bg-blue-50 text-blue-700 text-xs"
                              : "border-slate-200 text-slate-500 text-xs"
                          }
                        >
                          {surgery.status}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DoctorLayout>
  );
}
