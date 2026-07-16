import { useState } from "react";
import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Skeleton } from "@/components/ui/skeleton";
import { useListDepartments, useCreateDepartment, getListDepartmentsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Building2, Plus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const departmentSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
});

type DepartmentFormValues = z.infer<typeof departmentSchema>;

export default function Departments() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  
  const { data: departments, isLoading } = useListDepartments();
  const queryClient = useQueryClient();
  const createDepartment = useCreateDepartment();
  const { toast } = useToast();

  const form = useForm<DepartmentFormValues>({
    resolver: zodResolver(departmentSchema),
    defaultValues: {
      name: "",
      description: "",
    },
  });

  const onSubmit = (data: DepartmentFormValues) => {
    createDepartment.mutate({ data }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListDepartmentsQueryKey() });
        setIsDialogOpen(false);
        form.reset();
        toast({ title: "Success", description: "Department created successfully." });
      },
      onError: () => toast({ title: "Error", description: "Failed to create department.", variant: "destructive" })
    });
  };

  return (
    <Layout title="Departments">
      <div className="flex flex-col gap-6">
        <div className="flex justify-between items-center">
          <p className="text-slate-500">Manage hospital departments and operational units.</p>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-blue-600 hover:bg-blue-700">
                <Plus className="w-4 h-4 mr-2" />
                Add Department
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add New Department</DialogTitle>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <FormField control={form.control} name="name" render={({ field }) => (
                    <FormItem><FormLabel>Department Name</FormLabel><FormControl><Input placeholder="e.g. Cardiology" {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField control={form.control} name="description" render={({ field }) => (
                    <FormItem><FormLabel>Description</FormLabel><FormControl><Input placeholder="Optional description" {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <div className="flex justify-end pt-4">
                    <Button type="submit" disabled={createDepartment.isPending} className="bg-blue-600 hover:bg-blue-700">
                      {createDepartment.isPending ? "Creating..." : "Create"}
                    </Button>
                  </div>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {isLoading ? (
            Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="bg-white border border-slate-200 rounded-lg p-6">
                <Skeleton className="h-6 w-32 mb-2" />
                <Skeleton className="h-4 w-full mb-4" />
                <Skeleton className="h-4 w-24" />
              </div>
            ))
          ) : departments?.length === 0 ? (
            <div className="col-span-full text-center py-12 text-slate-500 bg-white border border-slate-200 rounded-lg">
              No departments configured.
            </div>
          ) : (
            departments?.map((dept) => (
              <div key={dept.id} className="bg-white border border-slate-200 rounded-xl p-6 hover:shadow-md transition-shadow group">
                <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-lg flex items-center justify-center mb-4 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                  <Building2 className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-1">{dept.name}</h3>
                <p className="text-sm text-slate-500 mb-4 h-10 line-clamp-2">{dept.description || "No description provided."}</p>
                <div className="flex justify-between items-center text-sm border-t border-slate-100 pt-4 mt-auto">
                  <span className="text-slate-500 font-medium">Employees</span>
                  <span className="bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded-full font-semibold">{dept.employeeCount || 0}</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </Layout>
  );
}
