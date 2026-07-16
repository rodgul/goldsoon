import { useState } from "react";
import { useUser, useClerk } from "@clerk/react";
import { useLocation } from "wouter";
import { z } from "zod";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Form, FormControl, FormField, FormItem, FormLabel, FormMessage,
} from "@/components/ui/form";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  HeartPulse, Loader2, User, Stethoscope, Building2, FileText, Plus, Trash2,
} from "lucide-react";

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

const DOCUMENT_TYPES = [
  { value: "medical_license", label: "Medical License" },
  { value: "degree_certificate", label: "Degree Certificate" },
  { value: "government_id", label: "Government ID" },
  { value: "professional_registration", label: "Professional Registration" },
] as const;

const profileSchema = z.object({
  // Personal
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  dateOfBirth: z.string().optional(),
  gender: z.string().optional(),
  phone: z.string().optional().refine(
    (v) => !v || /^[+\d\s\-().]{7,20}$/.test(v),
    { message: "Invalid phone number format" }
  ),
  address: z.string().optional(),

  // Professional
  specialization: z.string().min(1, "Specialization is required"),
  qualification: z.string().min(1, "Qualification / degree is required"),
  licenseNumber: z.string().min(1, "Medical license number is required"),
  licenseAuthority: z.string().min(1, "Issuing authority is required"),
  licenseExpiry: z.string().min(1, "License expiry date is required").refine(
    (v) => new Date(v) > new Date(),
    { message: "License expiry must be a future date" }
  ),
  university: z.string().optional(),
  yearsExperience: z.coerce.number().int().min(0).max(60).optional().or(z.literal("")),
  languages: z.string().optional(),

  // Hospital
  preferredDepartment: z.string().optional(),
  consultationFee: z.coerce.number().min(0).optional().or(z.literal("")),

  // Documents
  documents: z.array(z.object({
    type: z.string().min(1, "Document type is required"),
    reference: z.string().min(1, "Reference / ID number is required"),
  })).optional(),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

export default function DoctorRegisterProfile() {
  const { user, isLoaded } = useUser();
  const { signOut } = useClerk();
  const [, navigate] = useLocation();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      firstName: user?.firstName ?? "",
      lastName: user?.lastName ?? "",
      dateOfBirth: "",
      gender: "",
      phone: "",
      address: "",
      specialization: "",
      qualification: "",
      licenseNumber: "",
      licenseAuthority: "",
      licenseExpiry: "",
      university: "",
      yearsExperience: "",
      languages: "",
      preferredDepartment: "",
      consultationFee: "",
      documents: [],
    },
  });

  const { fields: docFields, append: addDoc, remove: removeDoc } = useFieldArray({
    control: form.control,
    name: "documents",
  });

  // Populate name once Clerk loads
  if (isLoaded && user && !form.getValues("firstName") && !form.getValues("lastName")) {
    form.reset({
      ...form.getValues(),
      firstName: user.firstName ?? "",
      lastName: user.lastName ?? "",
    });
  }

  const onSubmit = async (data: ProfileFormValues) => {
    setIsSubmitting(true);
    setError(null);
    try {
      const documentsJson = data.documents && data.documents.length > 0
        ? JSON.stringify(data.documents)
        : undefined;

      const payload: Record<string, unknown> = {
        firstName: data.firstName,
        lastName: data.lastName,
        specialization: data.specialization,
        qualification: data.qualification,
        licenseNumber: data.licenseNumber,
        licenseAuthority: data.licenseAuthority,
        licenseExpiry: data.licenseExpiry,
        ...(data.dateOfBirth && { dateOfBirth: data.dateOfBirth }),
        ...(data.gender && { gender: data.gender }),
        ...(data.phone && { phone: data.phone }),
        ...(data.address && { address: data.address }),
        ...(data.university && { university: data.university }),
        ...(data.yearsExperience !== "" && data.yearsExperience !== undefined && { yearsExperience: Number(data.yearsExperience) }),
        ...(data.languages && { languages: data.languages }),
        ...(data.preferredDepartment && { preferredDepartment: data.preferredDepartment }),
        ...(data.consultationFee !== "" && data.consultationFee !== undefined && { consultationFee: Number(data.consultationFee) }),
        ...(documentsJson && { documents: documentsJson }),
      };

      const res = await fetch(`${basePath}/api/doctor/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        credentials: "include",
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error((body as { error?: string }).error ?? `HTTP ${res.status}`);
      }

      await user?.reload();
      navigate("/doctor/dashboard");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Registration failed. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isLoaded) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] bg-slate-50 px-4 py-10">
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center">
          <div className="w-14 h-14 bg-emerald-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-sm">
            <HeartPulse className="w-7 h-7 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">Complete Your Doctor Profile</h1>
          <p className="text-slate-500 text-sm mt-1">
            Your application will be reviewed by an Admin before you gain portal access.
          </p>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">

            {/* ── Section 1: Personal Information ─────────────────────────── */}
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-slate-100 flex items-center justify-center">
                    <User className="w-4 h-4 text-slate-600" />
                  </div>
                  <div>
                    <CardTitle className="text-base">Personal Information</CardTitle>
                    <CardDescription>Your basic contact details</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <FormField control={form.control} name="firstName" render={({ field }) => (
                    <FormItem>
                      <FormLabel>First Name <span className="text-red-500">*</span></FormLabel>
                      <FormControl><Input placeholder="Jane" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="lastName" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Last Name <span className="text-red-500">*</span></FormLabel>
                      <FormControl><Input placeholder="Smith" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <FormField control={form.control} name="dateOfBirth" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Date of Birth</FormLabel>
                      <FormControl><Input type="date" max={new Date().toISOString().split("T")[0]} {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="gender" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Gender</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl><SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger></FormControl>
                        <SelectContent>
                          <SelectItem value="male">Male</SelectItem>
                          <SelectItem value="female">Female</SelectItem>
                          <SelectItem value="other">Other</SelectItem>
                          <SelectItem value="prefer_not_to_say">Prefer not to say</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>
                <FormField control={form.control} name="phone" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Phone Number</FormLabel>
                    <FormControl><Input placeholder="+1 (555) 000-0000" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="address" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Address</FormLabel>
                    <FormControl><Input placeholder="123 Main St, City, State" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              </CardContent>
            </Card>

            {/* ── Section 2: Professional Information ─────────────────────── */}
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-emerald-50 flex items-center justify-center">
                    <Stethoscope className="w-4 h-4 text-emerald-600" />
                  </div>
                  <div>
                    <CardTitle className="text-base">Professional Information</CardTitle>
                    <CardDescription>Your qualifications and license details</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <FormField control={form.control} name="specialization" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Specialization <span className="text-red-500">*</span></FormLabel>
                      <FormControl><Input placeholder="e.g. Cardiology" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="qualification" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Qualification / Degree <span className="text-red-500">*</span></FormLabel>
                      <FormControl><Input placeholder="e.g. MBBS, MD" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <FormField control={form.control} name="licenseNumber" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Medical License Number <span className="text-red-500">*</span></FormLabel>
                      <FormControl><Input placeholder="ML-XXXXXXXX" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="licenseAuthority" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Issuing Authority <span className="text-red-500">*</span></FormLabel>
                      <FormControl><Input placeholder="e.g. State Medical Board" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>
                <FormField control={form.control} name="licenseExpiry" render={({ field }) => (
                  <FormItem>
                    <FormLabel>License Expiry Date <span className="text-red-500">*</span></FormLabel>
                    <FormControl>
                      <Input type="date" min={new Date().toISOString().split("T")[0]} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <div className="grid grid-cols-2 gap-4">
                  <FormField control={form.control} name="university" render={({ field }) => (
                    <FormItem>
                      <FormLabel>University <span className="text-slate-400 font-normal">(optional)</span></FormLabel>
                      <FormControl><Input placeholder="e.g. Johns Hopkins" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="yearsExperience" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Years of Experience <span className="text-slate-400 font-normal">(optional)</span></FormLabel>
                      <FormControl><Input type="number" min={0} max={60} placeholder="0" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>
                <FormField control={form.control} name="languages" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Languages Spoken <span className="text-slate-400 font-normal">(optional)</span></FormLabel>
                    <FormControl><Input placeholder="e.g. English, Spanish, French" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              </CardContent>
            </Card>

            {/* ── Section 3: Hospital Preferences ─────────────────────────── */}
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-blue-50 flex items-center justify-center">
                    <Building2 className="w-4 h-4 text-blue-600" />
                  </div>
                  <div>
                    <CardTitle className="text-base">Hospital Information</CardTitle>
                    <CardDescription>Department and fee preferences</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <FormField control={form.control} name="preferredDepartment" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Preferred Department <span className="text-slate-400 font-normal">(optional)</span></FormLabel>
                      <FormControl><Input placeholder="e.g. Cardiology, ICU" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="consultationFee" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Consultation Fee ($) <span className="text-slate-400 font-normal">(optional)</span></FormLabel>
                      <FormControl><Input type="number" min={0} step={0.01} placeholder="0.00" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>
              </CardContent>
            </Card>

            {/* ── Section 4: Document References ──────────────────────────── */}
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-amber-50 flex items-center justify-center">
                    <FileText className="w-4 h-4 text-amber-600" />
                  </div>
                  <div>
                    <CardTitle className="text-base">Document References <span className="text-slate-400 font-normal text-sm">(optional)</span></CardTitle>
                    <CardDescription>
                      Add reference numbers for your credential documents. Physical documents will be verified separately.
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                {docFields.map((field, index) => (
                  <div key={field.id} className="flex gap-3 items-start p-3 bg-slate-50 rounded-lg border border-slate-200">
                    <div className="flex-1 grid grid-cols-2 gap-3">
                      <FormField control={form.control} name={`documents.${index}.type`} render={({ field: f }) => (
                        <FormItem>
                          <FormLabel className="text-xs">Document Type</FormLabel>
                          <Select onValueChange={f.onChange} value={f.value}>
                            <FormControl><SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Select type" /></SelectTrigger></FormControl>
                            <SelectContent>
                              {DOCUMENT_TYPES.map((dt) => (
                                <SelectItem key={dt.value} value={dt.value}>{dt.label}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )} />
                      <FormField control={form.control} name={`documents.${index}.reference`} render={({ field: f }) => (
                        <FormItem>
                          <FormLabel className="text-xs">Reference / ID Number</FormLabel>
                          <FormControl><Input className="h-8 text-xs" placeholder="e.g. ML-2024-XXXXX" {...f} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />
                    </div>
                    <Button
                      type="button" variant="ghost" size="icon"
                      className="mt-5 h-8 w-8 text-slate-400 hover:text-red-500 hover:bg-red-50 shrink-0"
                      onClick={() => removeDoc(index)}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                ))}
                <Button
                  type="button" variant="outline" size="sm"
                  className="w-full border-dashed text-slate-500"
                  onClick={() => addDoc({ type: "", reference: "" })}
                >
                  <Plus className="w-4 h-4 mr-2" /> Add Document Reference
                </Button>
              </CardContent>
            </Card>

            {/* Error */}
            {error && (
              <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-4 py-3">
                {error}
              </div>
            )}

            {/* Submit */}
            <Button type="submit" disabled={isSubmitting} className="w-full bg-emerald-600 hover:bg-emerald-700 h-11">
              {isSubmitting ? (
                <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Submitting application…</>
              ) : (
                "Submit Registration"
              )}
            </Button>
          </form>
        </Form>

        <p className="text-center text-xs text-slate-400 pb-4">
          Signed in as {user?.primaryEmailAddress?.emailAddress}.{" "}
          <button
            onClick={() => signOut({ redirectUrl: basePath || "/" })}
            className="text-slate-500 underline hover:text-slate-700"
          >
            Sign out
          </button>
        </p>
      </div>
    </div>
  );
}
