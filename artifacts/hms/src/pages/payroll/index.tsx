import { useState } from "react";
import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import {
  useListPayroll,
  useCreatePayroll,
  useListEmployees,
  getListPayrollQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Wallet } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const payrollSchema = z.object({
  employeeId: z.coerce.number().min(1, "Employee is required"),
  salary: z.coerce.number().min(0, "Salary is required"),
  bonus: z.coerce.number().min(0).optional(),
  deductions: z.coerce.number().min(0).optional(),
  tax: z.coerce.number().min(0).optional(),
  month: z.string().min(1, "Month is required"),
});

type PayrollFormValues = z.infer<typeof payrollSchema>;

function currentMonth() {
  return new Date().toISOString().slice(0, 7);
}

export default function Payroll() {
  const [monthFilter, setMonthFilter] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const { data: payrollResp, isLoading } = useListPayroll({ month: monthFilter || undefined });
  const { data: employeesResp } = useListEmployees();
  const payroll = (payrollResp as any)?.data ?? (Array.isArray(payrollResp) ? payrollResp : []);
  const employees = (employeesResp as any)?.data ?? (Array.isArray(employeesResp) ? employeesResp : []);

  const queryClient = useQueryClient();
  const createPayroll = useCreatePayroll();
  const { toast } = useToast();

  const form = useForm<PayrollFormValues>({
    resolver: zodResolver(payrollSchema),
    defaultValues: {
      employeeId: 0,
      salary: 0,
      bonus: 0,
      deductions: 0,
      tax: 0,
      month: currentMonth(),
    },
  });

  const onSubmit = (data: PayrollFormValues) => {
    createPayroll.mutate({ data }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListPayrollQueryKey() });
        setIsDialogOpen(false);
        form.reset({ employeeId: 0, salary: 0, bonus: 0, deductions: 0, tax: 0, month: currentMonth() });
        toast({ title: "Success", description: "Payroll generated successfully." });
      },
      onError: () => toast({ title: "Error", description: "Failed to generate payroll.", variant: "destructive" }),
    });
  };

  const formatCurrency = (n: number) => `$${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  return (
    <Layout title="Payroll">
      <div className="flex flex-col gap-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="w-full sm:w-48">
            <Input
              type="month"
              value={monthFilter}
              onChange={(e) => setMonthFilter(e.target.value)}
              placeholder="Filter by month"
            />
          </div>

          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-blue-600 hover:bg-blue-700">
                <Plus className="w-4 h-4 mr-2" />
                Generate Payroll
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Generate Payroll</DialogTitle>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <FormField control={form.control} name="employeeId" render={({ field }) => (
                      <FormItem className="col-span-2">
                        <FormLabel>Employee</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value?.toString() || ""}>
                          <FormControl><SelectTrigger><SelectValue placeholder="Select employee" /></SelectTrigger></FormControl>
                          <SelectContent>
                            {employees?.map((e) => (
                              <SelectItem key={e.id} value={e.id.toString()}>{e.firstName} {e.lastName}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="month" render={({ field }) => (
                      <FormItem><FormLabel>Month</FormLabel><FormControl><Input type="month" {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="salary" render={({ field }) => (
                      <FormItem><FormLabel>Base Salary ($)</FormLabel><FormControl><Input type="number" step="0.01" {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="bonus" render={({ field }) => (
                      <FormItem><FormLabel>Bonus ($)</FormLabel><FormControl><Input type="number" step="0.01" {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="deductions" render={({ field }) => (
                      <FormItem><FormLabel>Deductions ($)</FormLabel><FormControl><Input type="number" step="0.01" {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="tax" render={({ field }) => (
                      <FormItem><FormLabel>Tax ($)</FormLabel><FormControl><Input type="number" step="0.01" {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                  </div>
                  <div className="flex justify-end pt-4">
                    <Button type="submit" disabled={createPayroll.isPending} className="bg-blue-600 hover:bg-blue-700">
                      {createPayroll.isPending ? "Generating..." : "Generate"}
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
                <TableHead>Month</TableHead>
                <TableHead className="text-right">Salary</TableHead>
                <TableHead className="text-right">Bonus</TableHead>
                <TableHead className="text-right">Deductions</TableHead>
                <TableHead className="text-right">Net Pay</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                    <TableCell className="text-right"><Skeleton className="h-4 w-16 ml-auto" /></TableCell>
                    <TableCell className="text-right"><Skeleton className="h-4 w-14 ml-auto" /></TableCell>
                    <TableCell className="text-right"><Skeleton className="h-4 w-14 ml-auto" /></TableCell>
                    <TableCell className="text-right"><Skeleton className="h-4 w-16 ml-auto" /></TableCell>
                    <TableCell><Skeleton className="h-6 w-20 rounded-full" /></TableCell>
                  </TableRow>
                ))
              ) : payroll.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-slate-500">
                    No payroll records found
                  </TableCell>
                </TableRow>
              ) : (
                payroll.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Wallet className="w-4 h-4 text-blue-500" />
                        <div className="font-semibold text-slate-900">{p.employeeName || `Employee #${p.employeeId}`}</div>
                      </div>
                    </TableCell>
                    <TableCell>{p.month}</TableCell>
                    <TableCell className="text-right text-slate-700">{formatCurrency(p.salary)}</TableCell>
                    <TableCell className="text-right text-emerald-600">{formatCurrency(p.bonus ?? 0)}</TableCell>
                    <TableCell className="text-right text-red-600">{formatCurrency((p.deductions ?? 0) + (p.tax ?? 0))}</TableCell>
                    <TableCell className="text-right font-semibold text-slate-900">{formatCurrency(p.netSalary)}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={p.status === "paid" ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-amber-50 text-amber-700 border-amber-200"}>
                        {p.status}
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
