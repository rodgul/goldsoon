import { Layout } from "@/components/layout";
import { useGetSettings, useUpdateSettings } from "@workspace/api-client-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useEffect, useRef } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { Save } from "lucide-react";

const settingsSchema = z.object({
  hospitalName: z.string().min(1, "Hospital name is required"),
  address: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email().optional().or(z.literal("")),
  timezone: z.string().optional(),
  currency: z.string().optional(),
  theme: z.string().optional(),
  language: z.string().optional(),
});

type SettingsFormValues = z.infer<typeof settingsSchema>;

export default function Settings() {
  const { data: settings, isLoading } = useGetSettings();
  const updateSettings = useUpdateSettings();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const form = useForm<SettingsFormValues>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      hospitalName: "",
      address: "",
      phone: "",
      email: "",
      timezone: "UTC",
      currency: "USD",
      theme: "light",
      language: "en",
    }
  });

  const initialized = useRef(false);

  useEffect(() => {
    if (settings && !initialized.current) {
      form.reset({
        hospitalName: settings.hospitalName || "",
        address: settings.address || "",
        phone: settings.phone || "",
        email: settings.email || "",
        timezone: settings.timezone || "UTC",
        currency: settings.currency || "USD",
        theme: settings.theme || "light",
        language: settings.language || "en",
      });
      initialized.current = true;
    }
  }, [settings, form]);

  const onSubmit = (data: SettingsFormValues) => {
    // There is no setting ID in the schema or we assume a singleton settings API
    // Actually the updateSettings hook likely expects no ID or hardcoded ID in backend
    // Checking api schema: useUpdateSettings -> patch /api/settings. No ID param.
    updateSettings.mutate({ data }, {
      onSuccess: () => {
        // queryClient.invalidateQueries({ queryKey: getGetSettingsQueryKey() });
        toast({ title: "Settings Saved", description: "Hospital configuration updated successfully." });
      },
      onError: () => toast({ title: "Error", description: "Failed to update settings.", variant: "destructive" })
    });
  };

  if (isLoading) {
    return (
      <Layout title="Settings">
        <div className="space-y-6">
          <Skeleton className="h-[400px] w-full rounded-xl" />
        </div>
      </Layout>
    );
  }

  return (
    <Layout title="Hospital Settings">
      <div className="max-w-4xl">
        <Card className="border-slate-200 shadow-sm">
          <CardHeader className="bg-slate-50/50 border-b border-slate-100">
            <CardTitle className="text-xl">General Configuration</CardTitle>
            <CardDescription>Manage your hospital's core information and system preferences.</CardDescription>
          </CardHeader>
          <CardContent className="p-6">
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
                <div className="space-y-4">
                  <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Identity</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField control={form.control} name="hospitalName" render={({ field }) => (
                      <FormItem className="col-span-full md:col-span-2"><FormLabel>Hospital Name</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="address" render={({ field }) => (
                      <FormItem className="col-span-full"><FormLabel>Full Address</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="phone" render={({ field }) => (
                      <FormItem><FormLabel>Contact Phone</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="email" render={({ field }) => (
                      <FormItem><FormLabel>Contact Email</FormLabel><FormControl><Input type="email" {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                  </div>
                </div>

                <div className="space-y-4 pt-4 border-t border-slate-100">
                  <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Localization & Preferences</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField control={form.control} name="timezone" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Timezone</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                          <SelectContent>
                            <SelectItem value="UTC">UTC (Universal)</SelectItem>
                            <SelectItem value="America/New_York">Eastern Time (US)</SelectItem>
                            <SelectItem value="America/Chicago">Central Time (US)</SelectItem>
                            <SelectItem value="America/Denver">Mountain Time (US)</SelectItem>
                            <SelectItem value="America/Los_Angeles">Pacific Time (US)</SelectItem>
                            <SelectItem value="Europe/London">London (UK)</SelectItem>
                          </SelectContent>
                        </Select>
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="currency" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Currency</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                          <SelectContent>
                            <SelectItem value="USD">USD ($)</SelectItem>
                            <SelectItem value="EUR">EUR (€)</SelectItem>
                            <SelectItem value="GBP">GBP (£)</SelectItem>
                            <SelectItem value="CAD">CAD ($)</SelectItem>
                            <SelectItem value="AUD">AUD ($)</SelectItem>
                          </SelectContent>
                        </Select>
                      </FormItem>
                    )} />
                  </div>
                </div>

                <div className="flex justify-end pt-4 border-t border-slate-100">
                  <Button type="submit" size="lg" className="bg-blue-600 hover:bg-blue-700" disabled={updateSettings.isPending}>
                    <Save className="w-4 h-4 mr-2" />
                    {updateSettings.isPending ? "Saving Changes..." : "Save Configuration"}
                  </Button>
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
