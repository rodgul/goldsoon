import { useState } from "react";
import { Layout } from "@/components/layout";
import { useParams, Link } from "wouter";
import { 
  useGetPatient, 
  useListPrescriptions, 
  useListLabReports, 
  useListVitals, 
  useListSurgeries,
  useCreateVital,
  useDischargePatient,
  getGetPatientQueryKey,
  getListVitalsQueryKey
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, User, Activity, FileText, Microscope, Stethoscope, Clock, HeartPulse, ShieldCheck, Thermometer, Plus } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

const vitalSchema = z.object({
  temperature: z.coerce.number().optional(),
  pulse: z.coerce.number().optional(),
  systolicBp: z.coerce.number().optional(),
  diastolicBp: z.coerce.number().optional(),
  respiration: z.coerce.number().optional(),
  weight: z.coerce.number().optional(),
  bloodSugar: z.coerce.number().optional(),
  oxygenSaturation: z.coerce.number().optional(),
  recordedAt: z.string().min(1),
});

type VitalFormValues = z.infer<typeof vitalSchema>;

export default function PatientDetail() {
  const { id } = useParams();
  const patientId = Number(id);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: patient, isLoading: isLoadingPatient } = useGetPatient(patientId, { 
    query: { enabled: !!patientId, queryKey: getGetPatientQueryKey(patientId) } 
  });
  
  const { data: prescriptions, isLoading: isLoadingPrescriptions } = useListPrescriptions({ patient_id: patientId });
  const { data: labReports, isLoading: isLoadingLabReports } = useListLabReports({ patient_id: patientId });
  const { data: vitals, isLoading: isLoadingVitals } = useListVitals(patientId);
  const { data: surgeries, isLoading: isLoadingSurgeries } = useListSurgeries({ patient_id: patientId });

  const createVital = useCreateVital();
  const dischargePatient = useDischargePatient();

  const [isVitalDialogOpen, setIsVitalDialogOpen] = useState(false);

  const vitalForm = useForm<VitalFormValues>({
    resolver: zodResolver(vitalSchema),
    defaultValues: {
      recordedAt: new Date().toISOString(),
    }
  });

  const onAddVital = (data: VitalFormValues) => {
    createVital.mutate({ patientId, data }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListVitalsQueryKey(patientId) });
        setIsVitalDialogOpen(false);
        vitalForm.reset();
        toast({ title: "Success", description: "Vitals added successfully." });
      },
      onError: () => toast({ title: "Error", description: "Failed to add vitals.", variant: "destructive" })
    });
  };

  const handleDischarge = () => {
    if (confirm("Are you sure you want to discharge this patient?")) {
      dischargePatient.mutate({ id: patientId, data: { dischargeDate: new Date().toISOString() } }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetPatientQueryKey(patientId) });
          toast({ title: "Success", description: "Patient discharged successfully." });
        },
        onError: () => toast({ title: "Error", description: "Failed to discharge patient.", variant: "destructive" })
      });
    }
  };

  if (isLoadingPatient) {
    return (
      <Layout>
        <div className="space-y-6">
          <Skeleton className="h-10 w-32" />
          <Card><CardContent className="h-40" /></Card>
        </div>
      </Layout>
    );
  }

  if (!patient) return <Layout><div className="p-8 text-center text-slate-500">Patient not found.</div></Layout>;

  return (
    <Layout title={`Patient: ${patient.firstName} ${patient.lastName}`}>
      <div className="flex flex-col gap-6">
        <div className="flex items-center gap-4">
          <Link href="/patients">
            <Button variant="outline" size="icon" className="h-8 w-8">
              <ArrowLeft className="w-4 h-4" />
            </Button>
          </Link>
          <div className="flex flex-1 items-center justify-between">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">
              {patient.firstName} {patient.lastName}
            </h2>
            <div className="flex gap-2">
              {patient.status !== 'Discharged' && (
                <Button variant="outline" className="text-emerald-600 border-emerald-200 hover:bg-emerald-50" onClick={handleDischarge} disabled={dischargePatient.isPending}>
                  Discharge Patient
                </Button>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="md:col-span-2">
            <CardContent className="p-6">
              <div className="flex flex-col md:flex-row gap-8">
                <div className="w-24 h-24 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-3xl font-bold shrink-0">
                  {patient.firstName[0]}{patient.lastName[0]}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-8 gap-y-4 flex-1">
                  <div>
                    <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Patient ID</p>
                    <p className="font-medium">#{patient.id}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Age / Gender</p>
                    <p className="font-medium">{patient.age || 'N/A'} yrs / {patient.gender}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Blood Group</p>
                    <Badge variant="outline" className="text-red-600 border-red-200 bg-red-50">{patient.bloodGroup || 'N/A'}</Badge>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Admission Date</p>
                    <p className="font-medium">{new Date(patient.admissionDate).toLocaleDateString()}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Patient Type</p>
                    <p className="font-medium">{patient.patientType}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Status</p>
                    <Badge className={patient.status === 'Stable' || patient.status === 'Admitted' ? 'bg-emerald-100 text-emerald-700' : ''}>
                      {patient.status}
                    </Badge>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm text-slate-500 uppercase tracking-wider">Contact Info</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-sm font-medium text-slate-900">{patient.phone || 'No phone provided'}</p>
                <p className="text-xs text-slate-500">Phone</p>
              </div>
              <div>
                <p className="text-sm font-medium text-slate-900">{patient.email || 'No email provided'}</p>
                <p className="text-xs text-slate-500">Email</p>
              </div>
              <div>
                <p className="text-sm font-medium text-slate-900">{patient.emergencyContact || 'Not provided'}</p>
                <p className="text-xs text-slate-500">Emergency Contact</p>
              </div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="vitals" className="w-full">
          <TabsList className="grid grid-cols-4 lg:grid-cols-5 h-auto bg-slate-100/50 p-1">
            <TabsTrigger value="vitals" className="py-2.5 data-[state=active]:bg-white data-[state=active]:text-blue-600 data-[state=active]:shadow-sm">
              <Activity className="w-4 h-4 mr-2" /> <span className="hidden sm:inline">Vitals</span>
            </TabsTrigger>
            <TabsTrigger value="prescriptions" className="py-2.5 data-[state=active]:bg-white data-[state=active]:text-blue-600 data-[state=active]:shadow-sm">
              <FileText className="w-4 h-4 mr-2" /> <span className="hidden sm:inline">Prescriptions</span>
            </TabsTrigger>
            <TabsTrigger value="labs" className="py-2.5 data-[state=active]:bg-white data-[state=active]:text-blue-600 data-[state=active]:shadow-sm">
              <Microscope className="w-4 h-4 mr-2" /> <span className="hidden sm:inline">Lab Reports</span>
            </TabsTrigger>
            <TabsTrigger value="surgeries" className="py-2.5 data-[state=active]:bg-white data-[state=active]:text-blue-600 data-[state=active]:shadow-sm">
              <Stethoscope className="w-4 h-4 mr-2" /> <span className="hidden sm:inline">Surgeries</span>
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="vitals" className="mt-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Vitals History</CardTitle>
                  <CardDescription>Recent measurements and monitoring</CardDescription>
                </div>
                <Dialog open={isVitalDialogOpen} onOpenChange={setIsVitalDialogOpen}>
                  <DialogTrigger asChild>
                    <Button size="sm" className="bg-blue-600"><Plus className="w-4 h-4 mr-1" /> Add Vitals</Button>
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
                          <FormField control={vitalForm.control} name="oxygenSaturation" render={({ field }) => (
                            <FormItem><FormLabel>O2 Saturation (%)</FormLabel><FormControl><Input type="number" {...field} /></FormControl></FormItem>
                          )} />
                          <FormField control={vitalForm.control} name="bloodSugar" render={({ field }) => (
                            <FormItem><FormLabel>Blood Sugar</FormLabel><FormControl><Input type="number" {...field} /></FormControl></FormItem>
                          )} />
                        </div>
                        <Button type="submit" className="w-full" disabled={createVital.isPending}>Save Vitals</Button>
                      </form>
                    </Form>
                  </DialogContent>
                </Dialog>
              </CardHeader>
              <CardContent>
                {isLoadingVitals ? (
                  <Skeleton className="h-40 w-full" />
                ) : vitals?.length === 0 ? (
                  <div className="text-center py-8 text-slate-500">No vitals recorded yet.</div>
                ) : (
                  <div className="space-y-4">
                    {vitals?.map((vital) => (
                      <div key={vital.id} className="p-4 border border-slate-100 rounded-lg bg-slate-50 flex flex-wrap gap-4 md:gap-8 justify-between">
                        <div className="flex items-center gap-2 w-full md:w-auto text-sm text-slate-500 font-medium">
                          <Clock className="w-4 h-4" />
                          {new Date(vital.recordedAt).toLocaleString()}
                        </div>
                        <div className="flex gap-6 flex-wrap flex-1">
                          {vital.temperature && <div><span className="text-xs text-slate-500 block">Temp</span><span className="font-semibold text-slate-900">{vital.temperature}°C</span></div>}
                          {vital.pulse && <div><span className="text-xs text-slate-500 block">Pulse</span><span className="font-semibold text-slate-900">{vital.pulse} bpm</span></div>}
                          {(vital.systolicBp || vital.diastolicBp) && <div><span className="text-xs text-slate-500 block">BP</span><span className="font-semibold text-slate-900">{vital.systolicBp}/{vital.diastolicBp}</span></div>}
                          {vital.oxygenSaturation && <div><span className="text-xs text-slate-500 block">SpO2</span><span className="font-semibold text-slate-900">{vital.oxygenSaturation}%</span></div>}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="prescriptions" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Prescriptions</CardTitle>
                <CardDescription>Medication history</CardDescription>
              </CardHeader>
              <CardContent>
                {isLoadingPrescriptions ? <Skeleton className="h-40 w-full" /> : 
                 prescriptions?.length === 0 ? <div className="text-center py-8 text-slate-500">No prescriptions found.</div> : 
                 <div className="space-y-4">
                   {prescriptions?.map(p => (
                     <div key={p.id} className="p-4 border border-slate-100 rounded-lg">
                       <div className="flex justify-between items-start mb-2">
                         <div className="font-medium">Prescribed by {p.doctorName}</div>
                         <div className="text-sm text-slate-500">{new Date(p.prescribedDate).toLocaleDateString()}</div>
                       </div>
                       <div className="space-y-2 mt-4">
                         {p.items?.map((item, i) => (
                           <div key={i} className="flex items-center justify-between text-sm p-2 bg-slate-50 rounded">
                             <span className="font-medium text-blue-700">{item.medicineName}</span>
                             <span className="text-slate-600">{item.dosage} - {item.frequency} for {item.duration}</span>
                           </div>
                         ))}
                       </div>
                     </div>
                   ))}
                 </div>
                }
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="labs" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Laboratory Reports</CardTitle>
              </CardHeader>
              <CardContent>
                {isLoadingLabReports ? <Skeleton className="h-40 w-full" /> : 
                 labReports?.length === 0 ? <div className="text-center py-8 text-slate-500">No lab reports found.</div> : 
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                   {labReports?.map(lab => (
                     <div key={lab.id} className="p-4 border border-slate-200 rounded-lg shadow-sm">
                       <div className="flex justify-between mb-2">
                         <span className="font-semibold text-slate-900">{lab.testType}</span>
                         <Badge variant={lab.status === 'Completed' ? 'default' : 'secondary'}>{lab.status}</Badge>
                       </div>
                       <div className="text-sm text-slate-600 mt-2">
                         <span className="font-medium">Result:</span> {lab.result || 'Pending'}
                       </div>
                       <div className="text-xs text-slate-400 mt-4 flex items-center justify-between">
                         <span>{new Date(lab.reportDate).toLocaleDateString()}</span>
                         <span>By {lab.technicianName || 'N/A'}</span>
                       </div>
                     </div>
                   ))}
                 </div>
                }
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="surgeries" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Surgeries</CardTitle>
              </CardHeader>
              <CardContent>
                {isLoadingSurgeries ? <Skeleton className="h-40 w-full" /> : 
                 surgeries?.length === 0 ? <div className="text-center py-8 text-slate-500">No surgeries scheduled.</div> : 
                 <div className="space-y-4">
                   {surgeries?.map(s => (
                     <div key={s.id} className="p-4 border border-slate-200 rounded-lg flex items-center justify-between">
                       <div>
                         <div className="font-medium text-lg text-slate-900">{s.procedure || 'Procedure not specified'}</div>
                         <div className="text-sm text-slate-500 mt-1">Surgeon: {s.surgeonName} | OR: {s.operatingRoom}</div>
                         <div className="text-sm text-blue-600 mt-1 font-medium">{new Date(s.scheduledDate).toLocaleString()}</div>
                       </div>
                       <Badge>{s.status}</Badge>
                     </div>
                   ))}
                 </div>
                }
              </CardContent>
            </Card>
          </TabsContent>

        </Tabs>
      </div>
    </Layout>
  );
}
