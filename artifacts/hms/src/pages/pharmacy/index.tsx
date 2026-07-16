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
import { useListMedicines, useCreateMedicine, useListVendors, getListMedicinesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Search, Plus, AlertTriangle, Pill } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const medicineSchema = z.object({
  name: z.string().min(1, "Name is required"),
  category: z.string().min(1, "Category is required"),
  quantity: z.coerce.number().min(0),
  minimumStock: z.coerce.number().min(0),
  purchasePrice: z.coerce.number().min(0),
  sellingPrice: z.coerce.number().min(0),
  vendorId: z.coerce.number().optional(),
  expiryDate: z.string().optional(),
  description: z.string().optional(),
});

type MedicineFormValues = z.infer<typeof medicineSchema>;

const PAGE_SIZE = 25;

export default function Pharmacy() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string>("all");
  const [showLowStock, setShowLowStock] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [page, setPage] = useState(0);
  
  const { data: medicinesResp, isLoading } = useListMedicines({ 
    search: search || undefined,
    category: category !== "all" ? category : undefined,
    low_stock: showLowStock ? true : undefined
  });
  
  const { data: vendorsResp } = useListVendors();
  const queryClient = useQueryClient();
  const medicines = (medicinesResp as any)?.data ?? (Array.isArray(medicinesResp) ? medicinesResp : []);
  const medicinesTotal = (medicinesResp as any)?.total ?? medicines.length;
  const vendors = (vendorsResp as any)?.data ?? (Array.isArray(vendorsResp) ? vendorsResp : []);
  const pagedMedicines = medicines.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const createMedicine = useCreateMedicine();
  const { toast } = useToast();

  const form = useForm<MedicineFormValues>({
    resolver: zodResolver(medicineSchema),
    defaultValues: {
      name: "",
      category: "Tablet",
      quantity: 0,
      minimumStock: 50,
      purchasePrice: 0,
      sellingPrice: 0,
    },
  });

  const onSubmit = (data: MedicineFormValues) => {
    createMedicine.mutate({ data }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListMedicinesQueryKey() });
        setIsDialogOpen(false);
        setPage(0);
        form.reset();
        toast({ title: "Success", description: "Medicine added successfully." });
      },
      onError: () => toast({ title: "Error", description: "Failed to add medicine.", variant: "destructive" })
    });
  };

  const categories = ["Tablet", "Capsule", "Syrup", "Injection", "Ointment", "Drops", "Inhaler", "Other"];

  return (
    <Layout title="Pharmacy Inventory">
      <div className="flex flex-col gap-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-500" />
              <Input
                placeholder="Search medicines..."
                className="pl-9"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger className="w-full sm:w-40">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {categories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
              </SelectContent>
            </Select>
            <Button 
              variant={showLowStock ? "destructive" : "outline"}
              onClick={() => setShowLowStock(!showLowStock)}
              className={showLowStock ? "" : "text-slate-600 hover:text-slate-900"}
            >
              <AlertTriangle className="w-4 h-4 mr-2" />
              Low Stock
            </Button>
          </div>
          
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-blue-600 hover:bg-blue-700">
                <Plus className="w-4 h-4 mr-2" />
                Add Medicine
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Add New Medicine</DialogTitle>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <FormField control={form.control} name="name" render={({ field }) => (
                      <FormItem className="col-span-2"><FormLabel>Medicine Name</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="category" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Category</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl><SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger></FormControl>
                          <SelectContent>
                            {categories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="vendorId" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Vendor / Supplier</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value?.toString() || ""}>
                          <FormControl><SelectTrigger><SelectValue placeholder="Select vendor" /></SelectTrigger></FormControl>
                          <SelectContent>
                            {vendors?.map(v => <SelectItem key={v.id} value={v.id.toString()}>{v.company}</SelectItem>)}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="quantity" render={({ field }) => (
                      <FormItem><FormLabel>Initial Quantity</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="minimumStock" render={({ field }) => (
                      <FormItem><FormLabel>Minimum Stock Alert</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="purchasePrice" render={({ field }) => (
                      <FormItem><FormLabel>Purchase Price ($)</FormLabel><FormControl><Input type="number" step="0.01" {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="sellingPrice" render={({ field }) => (
                      <FormItem><FormLabel>Selling Price ($)</FormLabel><FormControl><Input type="number" step="0.01" {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="expiryDate" render={({ field }) => (
                      <FormItem><FormLabel>Expiry Date</FormLabel><FormControl><Input type="date" {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                  </div>
                  <div className="flex justify-end pt-4">
                    <Button type="submit" disabled={createMedicine.isPending} className="bg-blue-600 hover:bg-blue-700">
                      {createMedicine.isPending ? "Adding..." : "Add Medicine"}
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
                <TableHead>Medicine</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Supplier</TableHead>
                <TableHead className="text-right">Stock</TableHead>
                <TableHead className="text-right">Price</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                    <TableCell className="text-right"><Skeleton className="h-4 w-12 ml-auto" /></TableCell>
                    <TableCell className="text-right"><Skeleton className="h-4 w-16 ml-auto" /></TableCell>
                    <TableCell><Skeleton className="h-6 w-20 rounded-full" /></TableCell>
                  </TableRow>
                ))
              ) : medicines.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-slate-500">
                    No medicines found
                  </TableCell>
                </TableRow>
              ) : (
                pagedMedicines.map((med) => (
                  <TableRow key={med.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Pill className={`w-4 h-4 ${med.isLowStock ? 'text-red-500' : 'text-blue-500'}`} />
                        <div>
                          <div className="font-semibold text-slate-900">{med.name}</div>
                          {med.expiryDate && <div className="text-xs text-slate-500">Exp: {new Date(med.expiryDate).toLocaleDateString()}</div>}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>{med.category}</TableCell>
                    <TableCell>{med.vendorName || '-'}</TableCell>
                    <TableCell className="text-right font-medium">
                      <span className={med.isLowStock ? 'text-red-600' : 'text-slate-700'}>
                        {med.quantity}
                      </span>
                      <span className="text-xs text-slate-400 block">Min: {med.minimumStock}</span>
                    </TableCell>
                    <TableCell className="text-right font-medium text-slate-900">
                      ${med.sellingPrice.toFixed(2)}
                    </TableCell>
                    <TableCell>
                      {med.isLowStock ? (
                        <Badge variant="destructive" className="bg-red-100 text-red-700 hover:bg-red-200 shadow-none">Low Stock</Badge>
                      ) : (
                        <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200">In Stock</Badge>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          <Pagination
            page={page}
            pageSize={PAGE_SIZE}
            total={medicinesTotal}
            onPageChange={(p) => setPage(p)}
          />
        </div>
      </div>
    </Layout>
  );
}
