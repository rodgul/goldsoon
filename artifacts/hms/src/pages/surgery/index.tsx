import { useState } from "react";
import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useListSurgeries, useCreateSurgery, useListPatients, useListEmployees, useListDepartments, getListSurgeriesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Stethoscope, Plus, Calendar } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const surgerySchema = z.object({
  patientId: z.coerce.number().min(1, "Patient is required"),
  surgeonId: z.coerce.number().min(1, "Surgeon is required"),
  departmentId: z.coerce.number().min(1, "Department is required"),
  scheduledDate: z.string().min(1, "Date is required"),
  operatingRoom: z.string().optional(),
  diagnosis: z.string().optional(),
  procedure: z.string().optional(),
  status: z.string(),
  notes: z.string().optional(),
});

type SurgeryFormValues = z.infer<typeof surgerySchema>;

export default function Surgery() {
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  
  const { data: surgeries, isLoading } = useListSurgeries({
    status: statusFilter !== "all" ? statusFilter : undefined
  });
  
  const { data: patients } = useListPatients();
  const { data: doctors } = useListEmployees({ is_doctor: true });
  const { data: departments } = useListDepartments();
  
  const queryClient = useQueryClient();
  const createSurgery = useCreateSurgery();
  const { toast } = useToast();

  const form = useForm<SurgeryFormValues>({
    resolver: zodResolver(surgerySchema),
    defaultValues: {
      patientId: 0,
      surgeonId: 0,
      departmentId: 0,
      scheduledDate: "",
      operatingRoom: "OR-1",
      diagnosis: "",
      procedure: "",
      status: "Scheduled",
      notes: "",
    },
  });

  const onSubmit = (data: SurgeryFormValues) => {
    // Add a time so the backend doesn't complain about invalid date format if it expects ISO datetime
    const formattedData = {
      ...data,
      scheduledDate: data.scheduledDate.includes('T') ? data.scheduledDate : `${data.scheduledDate}T09:00:00Z`
    };

    createSurgery.mutate({ data: formattedData }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListSurgeriesQueryKey() });
        setIsDialogOpen(false);
        form.reset();
        toast({ title: "Success", description: "Surgery scheduled successfully." });
      },
      onError: () => toast({ title: "Error", description: "Failed to schedule surgery.", variant: "destructive" })
    });
  };

  return (
    <Layout title="Surgery Schedule">
      <div className="flex flex-col gap-6">
        <div className="flex justify-between items-center">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-48 bg-white">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Surgeries</SelectItem>
              <SelectItem value="Scheduled">Scheduled</SelectItem>
              <SelectItem value="In Progress">In Progress</SelectItem>
              <SelectItem value="Completed">Completed</SelectItem>
              <SelectItem value="Cancelled">Cancelled</SelectItem>
            </SelectContent>
          </Select>
          
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-blue-600 hover:bg-blue-700">
                <Plus className="w-4 h-4 mr-2" />
                Schedule Surgery
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Schedule New Surgery</DialogTitle>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <FormField control={form.control} name="patientId" render={({ field }) => (
                      <FormItem className="col-span-2">
                        <FormLabel>Patient</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value ? field.value.toString() : ""}>
                          <FormControl><SelectTrigger><SelectValue placeholder="Select patient" /></SelectTrigger></FormControl>
                          <SelectContent>
                            {patients?.map(p => <SelectItem key={p.id} value={p.id.toString()}>{p.firstName} {p.lastName} (ID: {p.id})</SelectItem>)}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="surgeonId" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Surgeon</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value ? field.value.toString() : ""}>
                          <FormControl><SelectTrigger><SelectValue placeholder="Select surgeon" /></SelectTrigger></FormControl>
                          <SelectContent>
                            {doctors?.map(d => <SelectItem key={d.id} value={d.id.toString()}>Dr. {d.firstName} {d.lastName}</SelectItem>)}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="departmentId" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Department</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value ? field.value.toString() : ""}>
                          <FormControl><SelectTrigger><SelectValue placeholder="Select department" /></SelectTrigger></FormControl>
                          <SelectContent>
                            {departments?.map(d => <SelectItem key={d.id} value={d.id.toString()}>{d.name}</SelectItem>)}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="procedure" render={({ field }) => (
                      <FormItem className="col-span-2"><FormLabel>Procedure</FormLabel><FormControl><Input placeholder="e.g. Appendectomy" {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="scheduledDate" render={({ field }) => (
                      <FormItem><FormLabel>Date & Time</FormLabel><FormControl><Input type="datetime-local" {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="operatingRoom" render={({ field }) => (
                      <FormItem><FormLabel>Operating Room</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                  </div>
                  <div className="flex justify-end pt-4">
                    <Button type="submit" disabled={createSurgery.isPending} className="bg-blue-600 hover:bg-blue-700">
                      {createSurgery.isPending ? "Scheduling..." : "Schedule Surgery"}
                    </Button>
                  </div>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <Table>
            <TableHeader className="bg-slate-50">
              <TableRow>
                <TableHead>Date / Time</TableHead>
                <TableHead>Patient</TableHead>
                <TableHead>Procedure</TableHead>
                <TableHead>Surgeon & OR</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-40" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-6 w-20 rounded-full" /></TableCell>
                  </TableRow>
                ))
              ) : surgeries?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8 text-slate-500">
                    No surgeries found
                  </TableCell>
                </TableRow>
              ) : (
                surgeries?.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2 text-blue-700">
                        <Calendar className="w-4 h-4" />
                        {new Date(s.scheduledDate).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                      </div>
                    </TableCell>
                    <TableCell className="font-semibold text-slate-900">{s.patientName}</TableCell>
                    <TableCell>
                      <div className="text-slate-900">{s.procedure}</div>
                      {s.diagnosis && <div className="text-xs text-slate-500">Dx: {s.diagnosis}</div>}
                    </TableCell>
                    <TableCell>
                      <div className="text-slate-800">Dr. {s.surgeonName}</div>
                      <div className="text-xs text-slate-500">{s.operatingRoom}</div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={
                        s.status === 'Completed' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                        s.status === 'Scheduled' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                        s.status === 'Cancelled' ? 'bg-red-50 text-red-700 border-red-200' :
                        'bg-slate-100 text-slate-700'
                      }>
                        {s.status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </Layout>
  );
}
