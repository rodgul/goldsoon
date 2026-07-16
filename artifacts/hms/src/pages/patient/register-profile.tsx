import { useUser } from "@clerk/react";
import { useLocation } from "wouter";
import { z } from "zod";
import { useForm } from "react-hook-form";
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
import { User, Phone, HeartPulse, ShieldCheck, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

const BLOOD_GROUPS = ["A+", "A−", "B+", "B−", "O+", "O−", "AB+", "AB−"];

const profileSchema = z.object({
  // Personal — required
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  dateOfBirth: z.string().min(1, "Date of birth is required").refine(
    (v) => new Date(v) < new Date(),
    { message: "Date of birth cannot be a future date" }
  ),
  gender: z.string().min(1, "Gender is required"),
  phone: z.string().min(1, "Phone number is required").refine(
    (v) => /^[+\d\s\-().]{7,20}$/.test(v),
    { message: "Invalid phone number format" }
  ),
  // Personal — optional
  address: z.string().optional(),

  // Emergency
  emergencyContactName: z.string().optional(),
  emergencyContactRelationship: z.string().optional(),
  emergencyContactPhone: z.string().optional().refine(
    (v) => !v || /^[+\d\s\-().]{7,20}$/.test(v),
    { message: "Invalid emergency contact phone format" }
  ),

  // Medical
  bloodGroup: z.string().optional(),
  allergies: z.string().optional(),
  medicalHistory: z.string().optional(),
  currentMedications: z.string().optional(),
  previousSurgeries: z.string().optional(),

  // Insurance
  insuranceProvider: z.string().optional(),
  insuranceNumber: z.string().optional(),
  policyHolderName: z.string().optional(),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

export default function PatientRegisterProfile() {
  const { user, isLoaded } = useUser();
  const [, navigate] = useLocation();
  const { toast } = useToast();

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      firstName: user?.firstName ?? "",
      lastName: user?.lastName ?? "",
      dateOfBirth: "",
      gender: "",
      phone: "",
      address: "",
      emergencyContactName: "",
      emergencyContactRelationship: "",
      emergencyContactPhone: "",
      bloodGroup: "",
      allergies: "",
      medicalHistory: "",
      currentMedications: "",
      previousSurgeries: "",
      insuranceProvider: "",
      insuranceNumber: "",
      policyHolderName: "",
    },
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
    try {
      const payload: Record<string, unknown> = {
        firstName: data.firstName,
        lastName: data.lastName,
        dateOfBirth: data.dateOfBirth,
        gender: data.gender,
        phone: data.phone,
        ...(data.address && { address: data.address }),
        ...(data.emergencyContactName && { emergencyContactName: data.emergencyContactName }),
        ...(data.emergencyContactRelationship && { emergencyContactRelationship: data.emergencyContactRelationship }),
        ...(data.emergencyContactPhone && { emergencyContactPhone: data.emergencyContactPhone }),
        ...(data.bloodGroup && { bloodGroup: data.bloodGroup }),
        ...(data.allergies && { allergies: data.allergies }),
        ...(data.medicalHistory && { medicalHistory: data.medicalHistory }),
        ...(data.currentMedications && { currentMedications: data.currentMedications }),
        ...(data.previousSurgeries && { previousSurgeries: data.previousSurgeries }),
        ...(data.insuranceProvider && { insuranceProvider: data.insuranceProvider }),
        ...(data.insuranceNumber && { insuranceNumber: data.insuranceNumber }),
        ...(data.policyHolderName && { policyHolderName: data.policyHolderName }),
      };

      const res = await fetch(`${basePath}/api/patient/register`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error((body as { error?: string }).error ?? "Registration failed");
      }

      await user?.reload();
      navigate("/patient/dashboard");
    } catch (err: any) {
      toast({ title: "Registration failed", description: err.message, variant: "destructive" });
    }
  };

  if (!isLoaded) return (
    <div className="flex min-h-[100dvh] items-center justify-center">
      <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
    </div>
  );

  const isSubmitting = form.formState.isSubmitting;

  return (
    <div className="min-h-[100dvh] bg-gradient-to-br from-blue-50 to-slate-100 px-4 py-10">
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center">
          <div className="flex items-center justify-center gap-2 mb-3">
            <img src={`${basePath}/logo.svg`} alt="Nexus HMS" className="w-10 h-10" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">Complete Your Health Profile</h1>
          <p className="text-sm text-slate-500 mt-1">
            This information helps your care team provide the best treatment.
          </p>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">

            {/* ── Section 1: Personal Information ─────────────────────────── */}
            <Card className="shadow-sm">
              <CardHeader className="pb-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-blue-100 flex items-center justify-center">
                    <User className="w-4 h-4 text-blue-600" />
                  </div>
                  <div>
                    <CardTitle className="text-base">Personal Information</CardTitle>
                    <CardDescription>Required to create your patient record</CardDescription>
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
                      <FormLabel>Date of Birth <span className="text-red-500">*</span></FormLabel>
                      <FormControl>
                        <Input type="date" max={new Date().toISOString().split("T")[0]} {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="gender" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Gender <span className="text-red-500">*</span></FormLabel>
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
                    <FormLabel>Phone Number <span className="text-red-500">*</span></FormLabel>
                    <FormControl><Input placeholder="+1 555 000 0000" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="address" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Address <span className="text-slate-400 font-normal">(optional)</span></FormLabel>
                    <FormControl><Input placeholder="123 Main St, City, State" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              </CardContent>
            </Card>

            {/* ── Section 2: Emergency Contact ─────────────────────────────── */}
            <Card className="shadow-sm">
              <CardHeader className="pb-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-red-100 flex items-center justify-center">
                    <Phone className="w-4 h-4 text-red-600" />
                  </div>
                  <div>
                    <CardTitle className="text-base">Emergency Contact <span className="text-slate-400 font-normal text-sm">(optional)</span></CardTitle>
                    <CardDescription>Who should we contact in an emergency?</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <FormField control={form.control} name="emergencyContactName" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Contact Name</FormLabel>
                      <FormControl><Input placeholder="Full name" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="emergencyContactRelationship" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Relationship</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl><SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger></FormControl>
                        <SelectContent>
                          <SelectItem value="spouse">Spouse</SelectItem>
                          <SelectItem value="parent">Parent</SelectItem>
                          <SelectItem value="child">Child</SelectItem>
                          <SelectItem value="sibling">Sibling</SelectItem>
                          <SelectItem value="friend">Friend</SelectItem>
                          <SelectItem value="other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>
                <FormField control={form.control} name="emergencyContactPhone" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Contact Phone</FormLabel>
                    <FormControl><Input placeholder="+1 555 000 0000" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              </CardContent>
            </Card>

            {/* ── Section 3: Medical Information ──────────────────────────── */}
            <Card className="shadow-sm">
              <CardHeader className="pb-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-emerald-100 flex items-center justify-center">
                    <HeartPulse className="w-4 h-4 text-emerald-600" />
                  </div>
                  <div>
                    <CardTitle className="text-base">Medical Information <span className="text-slate-400 font-normal text-sm">(optional)</span></CardTitle>
                    <CardDescription>Helps your doctor provide safe and informed care</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField control={form.control} name="bloodGroup" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Blood Group</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl><SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger></FormControl>
                      <SelectContent>
                        {BLOOD_GROUPS.map((g) => <SelectItem key={g} value={g}>{g}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="allergies" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Known Allergies</FormLabel>
                    <FormControl>
                      <Textarea placeholder="e.g. Penicillin, peanuts, latex…" rows={2} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="medicalHistory" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Medical History</FormLabel>
                    <FormControl>
                      <Textarea placeholder="List any chronic conditions, past illnesses, or ongoing health issues…" rows={3} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="currentMedications" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Current Medications</FormLabel>
                    <FormControl>
                      <Textarea placeholder="List medications and dosages you are currently taking…" rows={2} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="previousSurgeries" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Previous Surgeries</FormLabel>
                    <FormControl>
                      <Textarea placeholder="List any past surgeries with approximate dates…" rows={2} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              </CardContent>
            </Card>

            {/* ── Section 4: Insurance ─────────────────────────────────────── */}
            <Card className="shadow-sm">
              <CardHeader className="pb-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center">
                    <ShieldCheck className="w-4 h-4 text-slate-600" />
                  </div>
                  <div>
                    <CardTitle className="text-base">Insurance Information <span className="text-slate-400 font-normal text-sm">(optional)</span></CardTitle>
                    <CardDescription>Speeds up billing and coverage verification</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField control={form.control} name="insuranceProvider" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Insurance Provider</FormLabel>
                    <FormControl><Input placeholder="e.g. BlueCross BlueShield" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <div className="grid grid-cols-2 gap-4">
                  <FormField control={form.control} name="insuranceNumber" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Policy / Member Number</FormLabel>
                      <FormControl><Input placeholder="e.g. XYZ-123456" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="policyHolderName" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Policy Holder Name</FormLabel>
                      <FormControl><Input placeholder="Name on the policy" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>
              </CardContent>
            </Card>

            {/* Submit */}
            <Button type="submit" disabled={isSubmitting} className="w-full bg-blue-600 hover:bg-blue-700 h-11">
              {isSubmitting
                ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Setting up your account…</>
                : "Access My Health Portal"}
            </Button>
          </form>
        </Form>

        <p className="text-center text-xs text-slate-400 pb-4">
          Signed in as {user?.primaryEmailAddress?.emailAddress}
        </p>
      </div>
    </div>
  );
}
