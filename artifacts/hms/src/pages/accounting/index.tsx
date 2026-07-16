import { useState } from "react";
import { Layout } from "@/components/layout";
import {
  useGetAccountingSummary,
  useListPayables,
  useListReceivables,
  useCreateReceivable,
  useListPatients,
  getListReceivablesQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ArrowDownRight, ArrowUpRight, DollarSign, Plus, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

const receivableSchema = z.object({
  patientId: z.coerce.number().optional(),
  amount: z.coerce.number().positive("Amount must be positive"),
  description: z.string().min(1, "Description is required"),
  entryDate: z.string().min(1, "Date is required"),
  status: z.string().default("pending"),
});

type ReceivableFormValues = z.infer<typeof receivableSchema>;

export default function Accounting() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: summary, isLoading: isLoadingSummary } = useGetAccountingSummary();
  const { data: payablesResp, isLoading: isLoadingPayables } = useListPayables();
  const { data: receivablesResp, isLoading: isLoadingReceivables } = useListReceivables();
  const { data: patientsResp } = useListPatients({});
  const payables = (payablesResp as any)?.data ?? (Array.isArray(payablesResp) ? payablesResp : []);
  const receivables = (receivablesResp as any)?.data ?? (Array.isArray(receivablesResp) ? receivablesResp : []);
  const patients = (patientsResp as any)?.data ?? (Array.isArray(patientsResp) ? patientsResp : []);
  const createReceivable = useCreateReceivable();
  const [open, setOpen] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<ReceivableFormValues>({
    resolver: zodResolver(receivableSchema),
    defaultValues: {
      description: "",
      entryDate: new Date().toISOString().split("T")[0],
      status: "pending",
    },
  });

  const onSubmit = (data: ReceivableFormValues) => {
    createReceivable.mutate(
      { data: { ...data, amount: Number(data.amount), patientId: data.patientId || undefined } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListReceivablesQueryKey() });
          setOpen(false);
          reset();
          toast({ title: "Receivable created", description: "Entry added to accounts receivable." });
        },
        onError: () =>
          toast({ title: "Error", description: "Failed to create receivable.", variant: "destructive" }),
      },
    );
  };

  const formatMoney = (amount: number | undefined) => {
    if (amount === undefined) return "$0.00";
    return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(amount);
  };

  return (
    <Layout title="Accounting">
      <div className="flex flex-col gap-6">
        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="border-emerald-200 bg-emerald-50/30 shadow-sm">
            <CardContent className="p-6 flex flex-col justify-center h-full">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-medium text-emerald-800">Total Receivables</h3>
                <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600">
                  <ArrowUpRight className="w-4 h-4" />
                </div>
              </div>
              <p className="text-3xl font-bold text-emerald-900">
                {isLoadingSummary ? <Skeleton className="h-8 w-24" /> : formatMoney(summary?.totalReceivables)}
              </p>
              <div className="mt-2 text-xs text-emerald-600 font-medium">
                Pending: {formatMoney(summary?.pendingReceivables)}
              </div>
            </CardContent>
          </Card>

          <Card className="border-red-200 bg-red-50/30 shadow-sm">
            <CardContent className="p-6 flex flex-col justify-center h-full">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-medium text-red-800">Total Payables</h3>
                <div className="w-8 h-8 rounded-full bg-red-100 flex items-center justify-center text-red-600">
                  <ArrowDownRight className="w-4 h-4" />
                </div>
              </div>
              <p className="text-3xl font-bold text-red-900">
                {isLoadingSummary ? <Skeleton className="h-8 w-24" /> : formatMoney(summary?.totalPayables)}
              </p>
              <div className="mt-2 text-xs text-red-600 font-medium">
                Pending: {formatMoney(summary?.pendingPayables)}
              </div>
            </CardContent>
          </Card>

          <Card className="border-blue-200 bg-blue-50/30 shadow-sm">
            <CardContent className="p-6 flex flex-col justify-center h-full">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-medium text-blue-800">Net Position</h3>
                <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600">
                  <DollarSign className="w-4 h-4" />
                </div>
              </div>
              <p className="text-3xl font-bold text-blue-900">
                {isLoadingSummary ? (
                  <Skeleton className="h-8 w-24" />
                ) : (
                  formatMoney((summary?.totalReceivables || 0) - (summary?.totalPayables || 0))
                )}
              </p>
              <div className="mt-2 text-xs text-blue-600 font-medium">Current Balance</div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="receivables" className="w-full">
          <div className="flex items-center justify-between mb-4">
            <TabsList className="bg-white border border-slate-200 h-12 rounded-lg p-1">
              <TabsTrigger
                value="receivables"
                className="h-full px-6 data-[state=active]:bg-emerald-50 data-[state=active]:text-emerald-700 data-[state=active]:shadow-none"
              >
                Accounts Receivable
              </TabsTrigger>
              <TabsTrigger
                value="payables"
                className="h-full px-6 data-[state=active]:bg-red-50 data-[state=active]:text-red-700 data-[state=active]:shadow-none"
              >
                Accounts Payable
              </TabsTrigger>
            </TabsList>

            {/* Create Receivable dialog */}
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button className="bg-emerald-600 hover:bg-emerald-700 gap-2">
                  <Plus className="w-4 h-4" />
                  New Receivable
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-md">
                <DialogHeader>
                  <DialogTitle>Create Receivable</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 pt-1">
                  {/* Patient selector — links the charge to a patient's billing history */}
                  <div className="space-y-1.5">
                    <Label>Patient (optional)</Label>
                    <Controller
                      name="patientId"
                      control={control}
                      render={({ field }) => (
                        <Select
                          onValueChange={(v) => field.onChange(v === "none" ? undefined : Number(v))}
                          value={field.value?.toString() ?? "none"}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select patient…" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">No patient</SelectItem>
                            {patients?.map((p) => (
                              <SelectItem key={p.id} value={p.id.toString()}>
                                {p.firstName} {p.lastName}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                    <p className="text-xs text-slate-500">
                      Linking a patient allows them to view this charge in their billing page.
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="description">Description *</Label>
                    <Input id="description" placeholder="e.g. Consultation fee" {...register("description")} />
                    {errors.description && (
                      <p className="text-xs text-red-500">{errors.description.message}</p>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="amount">Amount ($) *</Label>
                      <Input id="amount" type="number" step="0.01" min="0.01" {...register("amount")} />
                      {errors.amount && (
                        <p className="text-xs text-red-500">{errors.amount.message}</p>
                      )}
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="entryDate">Date *</Label>
                      <Input id="entryDate" type="date" {...register("entryDate")} />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label>Status</Label>
                    <Controller
                      name="status"
                      control={control}
                      render={({ field }) => (
                        <Select onValueChange={field.onChange} value={field.value}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="pending">Pending</SelectItem>
                            <SelectItem value="paid">Paid</SelectItem>
                            <SelectItem value="cancelled">Cancelled</SelectItem>
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </div>

                  <div className="flex gap-2 pt-2">
                    <Button
                      type="submit"
                      disabled={createReceivable.isPending}
                      className="flex-1 bg-emerald-600 hover:bg-emerald-700"
                    >
                      {createReceivable.isPending ? (
                        <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Creating…</>
                      ) : (
                        "Create Receivable"
                      )}
                    </Button>
                    <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                      Cancel
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          <TabsContent value="receivables" className="mt-0">
            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <Table>
                <TableHeader className="bg-slate-50">
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Patient</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoadingReceivables ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-8">
                        <Skeleton className="h-8 w-8 mx-auto rounded-full" />
                      </TableCell>
                    </TableRow>
                  ) : receivables?.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-8 text-slate-500">
                        No receivables found. Create one using the button above.
                      </TableCell>
                    </TableRow>
                  ) : (
                    receivables?.map((r) => (
                      <TableRow key={r.id}>
                        <TableCell className="text-slate-600">
                          {new Date(r.entryDate).toLocaleDateString()}
                        </TableCell>
                        <TableCell className="font-semibold text-slate-900">
                          {r.patientName || <span className="text-slate-400 font-normal">—</span>}
                        </TableCell>
                        <TableCell className="text-slate-600">{r.description}</TableCell>
                        <TableCell className="text-right font-medium text-emerald-600">
                          +{formatMoney(r.amount)}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={
                              r.status === "paid"
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : "bg-orange-50 text-orange-700 border-orange-200"
                            }
                          >
                            {r.status}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </TabsContent>

          <TabsContent value="payables" className="mt-0">
            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <Table>
                <TableHeader className="bg-slate-50">
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Vendor / Destination</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoadingPayables ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-8">
                        <Skeleton className="h-8 w-8 mx-auto rounded-full" />
                      </TableCell>
                    </TableRow>
                  ) : payables?.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-8 text-slate-500">
                        No payables found.
                      </TableCell>
                    </TableRow>
                  ) : (
                    payables?.map((p) => (
                      <TableRow key={p.id}>
                        <TableCell className="text-slate-600">
                          {new Date(p.entryDate).toLocaleDateString()}
                        </TableCell>
                        <TableCell className="font-semibold text-slate-900">
                          {p.vendorName || <span className="text-slate-400 font-normal">—</span>}
                        </TableCell>
                        <TableCell className="text-slate-600">{p.description}</TableCell>
                        <TableCell className="text-right font-medium text-red-600">
                          -{formatMoney(p.amount)}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={
                              p.status === "paid"
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : "bg-orange-50 text-orange-700 border-orange-200"
                            }
                          >
                            {p.status}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
}
