import { useState } from "react";
import { Pagination } from "@/components/pagination";
import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Skeleton } from "@/components/ui/skeleton";
import { useListVendors, useCreateVendor, getListVendorsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Search, Plus, Briefcase } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const vendorSchema = z.object({
  company: z.string().min(1, "Company name is required"),
  contactPerson: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email().optional().or(z.literal("")),
  address: z.string().optional(),
  website: z.string().optional(),
  products: z.string().optional(),
  status: z.string(),
});

type VendorFormValues = z.infer<typeof vendorSchema>;

const PAGE_SIZE = 25;

export default function Vendors() {
  const [search, setSearch] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [page, setPage] = useState(0);

  const { data: vendorsResp, isLoading } = useListVendors();
  const queryClient = useQueryClient();
  const createVendor = useCreateVendor();
  const { toast } = useToast();
  const allVendors = (vendorsResp as any)?.data ?? (Array.isArray(vendorsResp) ? vendorsResp : []);

  const form = useForm<VendorFormValues>({
    resolver: zodResolver(vendorSchema),
    defaultValues: {
      company: "",
      contactPerson: "",
      phone: "",
      email: "",
      address: "",
      website: "",
      products: "",
      status: "active",
    },
  });

  const onSubmit = (data: VendorFormValues) => {
    createVendor.mutate({ data }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListVendorsQueryKey() });
        setIsDialogOpen(false);
        setPage(0);
        form.reset();
        toast({ title: "Success", description: "Vendor added successfully." });
      },
      onError: () => toast({ title: "Error", description: "Failed to add vendor.", variant: "destructive" }),
    });
  };

  const filteredVendors = allVendors.filter((v: any) =>
    !search || v.company.toLowerCase().includes(search.toLowerCase()) || v.products?.toLowerCase().includes(search.toLowerCase())
  );
  const pagedVendors = filteredVendors.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  return (
    <Layout title="Vendors">
      <div className="flex flex-col gap-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-500" />
            <Input
              placeholder="Search vendors..."
              className="pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-blue-600 hover:bg-blue-700">
                <Plus className="w-4 h-4 mr-2" />
                Add Vendor
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Add New Vendor</DialogTitle>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <FormField control={form.control} name="company" render={({ field }) => (
                      <FormItem className="col-span-2"><FormLabel>Company Name</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="contactPerson" render={({ field }) => (
                      <FormItem><FormLabel>Contact Person</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="phone" render={({ field }) => (
                      <FormItem><FormLabel>Phone</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="email" render={({ field }) => (
                      <FormItem><FormLabel>Email</FormLabel><FormControl><Input type="email" {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="website" render={({ field }) => (
                      <FormItem><FormLabel>Website</FormLabel><FormControl><Input placeholder="https://..." {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="address" render={({ field }) => (
                      <FormItem className="col-span-2"><FormLabel>Address</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="products" render={({ field }) => (
                      <FormItem className="col-span-2"><FormLabel>Products / Services</FormLabel><FormControl><Input placeholder="e.g. Surgical supplies, imaging equipment" {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                  </div>
                  <div className="flex justify-end pt-4">
                    <Button type="submit" disabled={createVendor.isPending} className="bg-blue-600 hover:bg-blue-700">
                      {createVendor.isPending ? "Adding..." : "Add Vendor"}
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
                <TableHead>Vendor</TableHead>
                <TableHead>Contact</TableHead>
                <TableHead>Products</TableHead>
                <TableHead>Website</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-6 w-16 rounded-full" /></TableCell>
                  </TableRow>
                ))
              ) : filteredVendors.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8 text-slate-500">
                    No vendors found
                  </TableCell>
                </TableRow>
              ) : (
                pagedVendors.map((vendor) => (
                  <TableRow key={vendor.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Briefcase className="w-4 h-4 text-blue-500" />
                        <div className="font-semibold text-slate-900">{vendor.company}</div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm text-slate-700">{vendor.contactPerson || "-"}</div>
                      <div className="text-xs text-slate-500">{vendor.phone || vendor.email || ""}</div>
                    </TableCell>
                    <TableCell className="text-slate-600 max-w-xs truncate">{vendor.products || "-"}</TableCell>
                    <TableCell>
                      {vendor.website ? (
                        <a href={vendor.website} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline">
                          {vendor.website.replace(/^https?:\/\//, "")}
                        </a>
                      ) : "-"}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={vendor.status === "active" ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-slate-100 text-slate-600 border-slate-200"}>
                        {vendor.status}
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
            total={filteredVendors.length}
            onPageChange={(p) => setPage(p)}
          />
        </div>
      </div>
    </Layout>
  );
}
