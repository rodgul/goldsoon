import { useState } from "react";
import { Layout } from "@/components/layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  useListAccounts,
  useListPendingDoctorAccounts,
  useApproveDoctorAccount,
  useRejectDoctorAccount,
  useUpdateAccountRole,
  useDeactivateAccount,
  useReactivateAccount,
  getListAccountsQueryKey,
  getListPendingDoctorAccountsQueryKey,
} from "@workspace/api-client-react";
import type { AccountRoleInputRole } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { ShieldCheck, UserCheck, UserX, Ban, RotateCcw, Eye } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

// A pending doctor summary row from /admin/accounts/pending-doctors
type PendingDoctor = {
  clerkUserId: string;
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  approvalStatus: string | null;
  specialization?: string | null;
  qualification?: string | null;
  licenseNumber?: string | null;
  licenseAuthority?: string | null;
  licenseExpiry?: string | null;
  university?: string | null;
  yearsExperience?: number | null;
  languages?: string | null;
  documents?: string | null;
  consultationFee?: number | null;
  preferredDepartment?: string | null;
  phone?: string | null;
  address?: string | null;
  dateOfBirth?: string | null;
  gender?: string | null;
};

function DocDetailRow({ label, value }: { label: string; value?: string | number | null }) {
  if (!value && value !== 0) return null;
  return (
    <div className="grid grid-cols-3 gap-2 text-sm py-1.5 border-b border-slate-100 last:border-0">
      <dt className="text-slate-500 font-medium">{label}</dt>
      <dd className="col-span-2 text-slate-800">{String(value)}</dd>
    </div>
  );
}

function DoctorReviewDialog({ doctor, onApprove, onReject }: {
  doctor: PendingDoctor;
  onApprove: () => void;
  onReject: () => void;
}) {
  const documents = (() => {
    try {
      return doctor.documents ? JSON.parse(doctor.documents) as { type: string; reference: string }[] : [];
    } catch {
      return [];
    }
  })();

  const docTypeLabel: Record<string, string> = {
    medical_license: "Medical License",
    degree_certificate: "Degree Certificate",
    government_id: "Government ID",
    professional_registration: "Professional Registration",
  };

  return (
    <div className="space-y-5">
      {/* Personal */}
      <section>
        <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Personal</h3>
        <dl>
          <DocDetailRow label="Full Name" value={`${doctor.firstName ?? ""} ${doctor.lastName ?? ""}`.trim()} />
          <DocDetailRow label="Email" value={doctor.email} />
          <DocDetailRow label="Date of Birth" value={doctor.dateOfBirth} />
          <DocDetailRow label="Gender" value={doctor.gender} />
          <DocDetailRow label="Phone" value={doctor.phone} />
          <DocDetailRow label="Address" value={doctor.address} />
        </dl>
      </section>

      {/* Professional */}
      <section>
        <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Professional</h3>
        <dl>
          <DocDetailRow label="Specialization" value={doctor.specialization} />
          <DocDetailRow label="Qualification" value={doctor.qualification} />
          <DocDetailRow label="License Number" value={doctor.licenseNumber} />
          <DocDetailRow label="Issuing Authority" value={doctor.licenseAuthority} />
          <DocDetailRow label="License Expiry" value={doctor.licenseExpiry} />
          <DocDetailRow label="University" value={doctor.university} />
          <DocDetailRow label="Years of Experience" value={doctor.yearsExperience} />
          <DocDetailRow label="Languages" value={doctor.languages} />
        </dl>
      </section>

      {/* Hospital prefs */}
      <section>
        <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Hospital Preferences</h3>
        <dl>
          <DocDetailRow label="Preferred Department" value={doctor.preferredDepartment} />
          <DocDetailRow label="Consultation Fee" value={doctor.consultationFee != null ? `$${doctor.consultationFee}` : null} />
        </dl>
      </section>

      {/* Documents */}
      {documents.length > 0 && (
        <section>
          <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Document References</h3>
          <div className="space-y-1.5">
            {documents.map((doc, i) => (
              <div key={i} className="flex items-center justify-between bg-slate-50 rounded px-3 py-2 text-sm border border-slate-200">
                <span className="text-slate-600 font-medium">{docTypeLabel[doc.type] ?? doc.type}</span>
                <span className="text-slate-500 font-mono text-xs">{doc.reference}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Actions */}
      <div className="flex gap-3 pt-2">
        <Button className="flex-1 bg-green-600 hover:bg-green-700" onClick={onApprove}>
          <UserCheck className="w-4 h-4 mr-2" /> Approve
        </Button>
        <Button variant="outline" className="flex-1 text-red-600 border-red-200 hover:bg-red-50" onClick={onReject}>
          <UserX className="w-4 h-4 mr-2" /> Reject
        </Button>
      </div>
    </div>
  );
}

export default function Accounts() {
  const { data: accounts, isLoading } = useListAccounts();
  const { data: pendingDoctors, isLoading: isPendingLoading } = useListPendingDoctorAccounts();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [reviewDoctor, setReviewDoctor] = useState<PendingDoctor | null>(null);

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: getListAccountsQueryKey() });
    queryClient.invalidateQueries({ queryKey: getListPendingDoctorAccountsQueryKey() });
  };

  const approve = useApproveDoctorAccount();
  const reject = useRejectDoctorAccount();
  const updateRole = useUpdateAccountRole();
  const deactivate = useDeactivateAccount();
  const reactivate = useReactivateAccount();

  const onApprove = (clerkUserId: string) =>
    approve.mutate({ clerkUserId }, {
      onSuccess: () => { invalidate(); setReviewDoctor(null); toast({ title: "Doctor approved" }); },
      onError: () => toast({ title: "Error", description: "Failed to approve account.", variant: "destructive" }),
    });

  const onReject = (clerkUserId: string) =>
    reject.mutate({ clerkUserId }, {
      onSuccess: () => { invalidate(); setReviewDoctor(null); toast({ title: "Doctor rejected" }); },
      onError: () => toast({ title: "Error", description: "Failed to reject account.", variant: "destructive" }),
    });

  const onRoleChange = (clerkUserId: string, role: AccountRoleInputRole) =>
    updateRole.mutate({ clerkUserId, data: { role } }, {
      onSuccess: () => { invalidate(); toast({ title: "Role updated" }); },
      onError: () => toast({ title: "Error", description: "Failed to update role.", variant: "destructive" }),
    });

  const onDeactivate = (clerkUserId: string) =>
    deactivate.mutate({ clerkUserId }, {
      onSuccess: () => { invalidate(); toast({ title: "Account deactivated" }); },
      onError: () => toast({ title: "Error", description: "Failed to deactivate account.", variant: "destructive" }),
    });

  const onReactivate = (clerkUserId: string) =>
    reactivate.mutate({ clerkUserId }, {
      onSuccess: () => { invalidate(); toast({ title: "Account reactivated" }); },
      onError: () => toast({ title: "Error", description: "Failed to reactivate account.", variant: "destructive" }),
    });

  return (
    <Layout title="Accounts">
      <div className="flex flex-col gap-8">
        <div>
          <p className="text-slate-500">Manage platform accounts, roles, and doctor sign-up approvals.</p>
        </div>

        {/* Pending Doctor Approvals */}
        {(pendingDoctors?.length ?? 0) > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
            <h3 className="text-sm font-semibold text-amber-800 mb-3 flex items-center gap-2">
              <UserCheck className="w-4 h-4" />
              Pending Doctor Approvals ({pendingDoctors?.length})
            </h3>
            <div className="space-y-2">
              {isPendingLoading ? (
                <Skeleton className="h-10 w-full" />
              ) : (
                pendingDoctors?.map((a) => {
                  const doc = a as unknown as PendingDoctor;
                  return (
                    <div key={doc.clerkUserId} className="flex items-center justify-between bg-white rounded-md border border-amber-100 px-4 py-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900">{doc.firstName} {doc.lastName}</p>
                        <p className="text-xs text-slate-500">{doc.email}</p>
                        {doc.specialization && (
                          <p className="text-xs text-emerald-700 mt-0.5">{doc.specialization}{doc.qualification ? ` · ${doc.qualification}` : ""}</p>
                        )}
                      </div>
                      <div className="flex gap-2 shrink-0 ml-4">
                        <Button
                          size="sm" variant="outline"
                          className="text-slate-600 border-slate-200 gap-1.5"
                          onClick={() => setReviewDoctor(doc)}
                        >
                          <Eye className="w-3.5 h-3.5" /> Review
                        </Button>
                        <Button size="sm" className="bg-green-600 hover:bg-green-700" onClick={() => onApprove(doc.clerkUserId)}>
                          Approve
                        </Button>
                        <Button size="sm" variant="outline" className="text-red-600 border-red-200 hover:bg-red-50" onClick={() => onReject(doc.clerkUserId)}>
                          Reject
                        </Button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* All Accounts table */}
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Approval</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell colSpan={6}><Skeleton className="h-6 w-full" /></TableCell>
                  </TableRow>
                ))
              ) : accounts?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-12 text-slate-500">No accounts yet.</TableCell>
                </TableRow>
              ) : (
                accounts?.map((a) => (
                  <TableRow key={a.clerkUserId}>
                    <TableCell className="font-medium text-slate-900">
                      {a.firstName || a.lastName ? `${a.firstName ?? ""} ${a.lastName ?? ""}`.trim() : "—"}
                    </TableCell>
                    <TableCell className="text-slate-500">{a.email ?? "—"}</TableCell>
                    <TableCell>
                      <Select value={a.role ?? undefined} onValueChange={(v) => onRoleChange(a.clerkUserId, v as AccountRoleInputRole)}>
                        <SelectTrigger className="w-32 h-8">
                          <SelectValue placeholder="No role" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="admin">Admin</SelectItem>
                          <SelectItem value="doctor">Doctor</SelectItem>
                          <SelectItem value="patient">Patient</SelectItem>
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell>
                      {a.banned ? (
                        <Badge variant="destructive">Deactivated</Badge>
                      ) : (
                        <Badge className="bg-green-100 text-green-700 hover:bg-green-100">Active</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      {a.role === "doctor" ? (
                        <Badge
                          className={
                            a.approvalStatus === "approved"
                              ? "bg-green-100 text-green-700 hover:bg-green-100"
                              : a.approvalStatus === "rejected"
                              ? "bg-red-100 text-red-700 hover:bg-red-100"
                              : "bg-amber-100 text-amber-700 hover:bg-amber-100"
                          }
                        >
                          {a.approvalStatus ?? "pending"}
                        </Badge>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      {a.banned ? (
                        <Button size="sm" variant="outline" onClick={() => onReactivate(a.clerkUserId)}>
                          <RotateCcw className="w-3.5 h-3.5 mr-1" /> Reactivate
                        </Button>
                      ) : (
                        <Button size="sm" variant="outline" className="text-red-600 border-red-200 hover:bg-red-50" onClick={() => onDeactivate(a.clerkUserId)}>
                          <Ban className="w-3.5 h-3.5 mr-1" /> Deactivate
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-400">
          <ShieldCheck className="w-3.5 h-3.5" />
          Roles are enforced server-side — changing a role here takes effect on the account's next request.
        </div>
      </div>

      {/* Doctor Review Dialog */}
      <Dialog open={!!reviewDoctor} onOpenChange={(open) => { if (!open) setReviewDoctor(null); }}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              Doctor Application — {reviewDoctor?.firstName} {reviewDoctor?.lastName}
            </DialogTitle>
          </DialogHeader>
          {reviewDoctor && (
            <DoctorReviewDialog
              doctor={reviewDoctor}
              onApprove={() => onApprove(reviewDoctor.clerkUserId)}
              onReject={() => onReject(reviewDoctor.clerkUserId)}
            />
          )}
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
