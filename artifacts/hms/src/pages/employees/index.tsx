import { useState } from "react";
import { Pagination } from "@/components/pagination";
import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useListEmployees, useCreateEmployee, useListDepartments, getListEmployeesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Search, Plus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const employeeSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  gender: z.string().optional(),
  departmentId: z.coerce.number().min(1, "Department is required"),
  designation: z.string().min(1, "Designation is required"),
  phone: z.string().optional(),
  email: z.string().email().optional().or(z.literal("")),
  status: z.string(),
  joiningDate: z.string().min(1, "Joining date is required"),
  isDoctor: z.boolean().optional(),
  specialization: z.string().optional(),
});

type EmployeeFormValues = z.infer<typeof employeeSchema>;

const PAGE_SIZE = 25;

export default function Employees() {
  const [search, setSearch] = useState("");
  const [isDoctorFilter, setIsDoctorFilter] = useState<string>("all");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [page, setPage] = useState(0);
  
  const { data: employeesResp, isLoading } = useListEmployees({ 
    search: search || undefined,
    is_doctor: isDoctorFilter === "true" ? true : isDoctorFilter === "false" ? false : undefined
  });
  const { data: departments } = useListDepartments();
  const employees = (employeesResp as any)?.data ?? (Array.isArray(employeesResp) ? employeesResp : []);
  const employeesTotal = (employeesResp as any)?.total ?? employees.length;
  const pagedEmployees = employees.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  
  const queryClient = useQueryClient();
  const createEmployee = useCreateEmployee();
  const { toast } = useToast();

  const form = useForm<EmployeeFormValues>({
    resolver: zodResolver(employeeSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      gender: "Male",
      departmentId: 0,
      designation: "",
      phone: "",
      email: "",
      status: "Active",
      joiningDate: new Date().toISOString().split('T')[0],
      isDoctor: false,
      specialization: "",
    },
  });

  const onSubmit = (data: EmployeeFormValues) => {
    createEmployee.mutate({ data }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListEmployeesQueryKey() });
        setIsDialogOpen(false);
        setPage(0);
        form.reset();
        toast({ title: "Success", description: "Employee added successfully." });
      },
      onError: () => {
        toast({ title: "Error", description: "Failed to add employee.", variant: "destructive" });
      }
    });
  };

  return (
    <Layout title="Employees & Staff">
      <div className="flex flex-col gap-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-500" />
              <Input
                placeholder="Search staff..."
                className="pl-9"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <Select value={isDoctorFilter} onValueChange={setIsDoctorFilter}>
              <SelectTrigger className="w-full sm:w-40">
                <SelectValue placeholder="Staff Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Staff</SelectItem>
                <SelectItem value="true">Doctors Only</SelectItem>
                <SelectItem value="false">Non-Medical Staff</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-blue-600 hover:bg-blue-700">
                <Plus className="w-4 h-4 mr-2" />
                Add Employee
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Add New Employee</DialogTitle>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <FormField control={form.control} name="firstName" render={({ field }) => (
                      <FormItem><FormLabel>First Name</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="lastName" render={({ field }) => (
                      <FormItem><FormLabel>Last Name</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="email" render={({ field }) => (
                      <FormItem><FormLabel>Email</FormLabel><FormControl><Input type="email" {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="phone" render={({ field }) => (
                      <FormItem><FormLabel>Phone</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="departmentId" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Department</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value?.toString() || ""}>
                          <FormControl><SelectTrigger><SelectValue placeholder="Select department" /></SelectTrigger></FormControl>
                          <SelectContent>
                            {departments?.map(d => (
                              <SelectItem key={d.id} value={d.id.toString()}>{d.name}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="designation" render={({ field }) => (
                      <FormItem><FormLabel>Designation</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="joiningDate" render={({ field }) => (
                      <FormItem><FormLabel>Joining Date</FormLabel><FormControl><Input type="date" {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="isDoctor" render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                        <div className="space-y-0.5">
                          <FormLabel className="text-base">Is a Doctor?</FormLabel>
                        </div>
                        <FormControl>
                          <input type="checkbox" checked={field.value} onChange={field.onChange} className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-600" />
                        </FormControl>
                      </FormItem>
                    )} />
                  </div>
                  {form.watch("isDoctor") && (
                    <div className="pt-2">
                      <FormField control={form.control} name="specialization" render={({ field }) => (
                        <FormItem><FormLabel>Specialization</FormLabel><FormControl><Input placeholder="e.g. Cardiology, Neurology" {...field} /></FormControl><FormMessage /></FormItem>
                      )} />
                    </div>
                  )}
                  <div className="flex justify-end pt-4">
                    <Button type="submit" disabled={createEmployee.isPending} className="bg-blue-600 hover:bg-blue-700">
                      {createEmployee.isPending ? "Adding..." : "Add Employee"}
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
                <TableHead>Employee</TableHead>
                <TableHead>Department</TableHead>
                <TableHead>Designation</TableHead>
                <TableHead>Contact</TableHead>
                <TableHead>Joined</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                    <TableCell><Skeleton className="h-6 w-16 rounded-full" /></TableCell>
                  </TableRow>
                ))
              ) : employees.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-slate-500">
                    No employees found
                  </TableCell>
                </TableRow>
              ) : (
                pagedEmployees?.map((emp) => (
                  <TableRow key={emp.id}>
                    <TableCell>
                      <div className="font-medium text-slate-900">
                        {emp.isDoctor && <span className="text-blue-600 font-semibold mr-1">Dr.</span>}
                        {emp.firstName} {emp.lastName}
                      </div>
                      <div className="text-xs text-slate-500">#{emp.id}</div>
                    </TableCell>
                    <TableCell>{emp.departmentName || 'N/A'}</TableCell>
                    <TableCell>
                      <span className="font-medium text-slate-700">{emp.designation}</span>
                      {emp.specialization && <div className="text-xs text-slate-500">{emp.specialization}</div>}
                    </TableCell>
                    <TableCell>
                      <div className="text-sm text-slate-700">{emp.email || 'N/A'}</div>
                      <div className="text-xs text-slate-500">{emp.phone}</div>
                    </TableCell>
                    <TableCell>{new Date(emp.joiningDate).toLocaleDateString()}</TableCell>
                    <TableCell>
                      <Badge variant={emp.status === 'Active' ? 'default' : 'secondary'} className={emp.status === 'Active' ? 'bg-emerald-100 text-emerald-700' : ''}>
                        {emp.status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          <Pagination
            page={page}
            pageSize={PAGE_SIZE}
            total={employeesTotal}
            onPageChange={(p) => setPage(p)}
          />
        </div>
      </div>
    </Layout>
  );
}
