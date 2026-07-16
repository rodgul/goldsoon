import { useClerk } from "@clerk/react";
import { DoctorLayout } from "@/components/doctor-layout";
import { Clock, CheckCircle2, XCircle, HeartPulse } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Employee } from "@workspace/api-client-react";

interface DoctorPendingScreenProps {
  profile: Employee | null;
}

/**
 * Shown when a doctor's account exists but hasn't been approved yet (or was
 * rejected). Replaces the normal dashboard/layout content with an informational
 * holding screen that keeps the user oriented without giving them platform access.
 */
export function DoctorPendingScreen({ profile }: DoctorPendingScreenProps) {
  const { signOut } = useClerk();
  const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

  const isRejected = profile?.approvalStatus === "rejected";

  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-slate-50 px-4">
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <div
            className={`w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-sm ${
              isRejected ? "bg-red-100" : "bg-amber-100"
            }`}
          >
            {isRejected ? (
              <XCircle className="w-8 h-8 text-red-500" />
            ) : (
              <Clock className="w-8 h-8 text-amber-500" />
            )}
          </div>
          <h1 className="text-xl font-bold text-slate-900 mb-2">
            {isRejected ? "Application not approved" : "Pending admin approval"}
          </h1>
          {isRejected ? (
            <p className="text-slate-500 text-sm">
              Your doctor account application was not approved. Please contact the hospital
              administrator for more information.
            </p>
          ) : (
            <p className="text-slate-500 text-sm">
              Your registration is under review. An admin will approve your account before
              you can access the doctor portal.
            </p>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
          {profile && (
            <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
              <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700 font-semibold">
                {profile.firstName.charAt(0)}{profile.lastName.charAt(0)}
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  Dr. {profile.firstName} {profile.lastName}
                </p>
                {profile.specialization && (
                  <p className="text-xs text-slate-400">{profile.specialization}</p>
                )}
              </div>
            </div>
          )}

          <div className="space-y-2.5">
            <div className="flex items-center gap-2.5 text-sm">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
              <span className="text-slate-600">Clerk account created</span>
            </div>
            <div className="flex items-center gap-2.5 text-sm">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
              <span className="text-slate-600">Professional profile submitted</span>
            </div>
            <div className="flex items-center gap-2.5 text-sm">
              {isRejected ? (
                <XCircle className="w-4 h-4 text-red-400 shrink-0" />
              ) : (
                <Clock className="w-4 h-4 text-amber-400 shrink-0" />
              )}
              <span className={isRejected ? "text-red-600" : "text-amber-600"}>
                {isRejected ? "Application rejected" : "Waiting for admin approval"}
              </span>
            </div>
          </div>

          <p className="text-xs text-slate-400 pt-1">
            You'll be able to access the doctor portal once an Admin approves your account from
            the HMS Accounts page.
          </p>
        </div>

        <div className="text-center mt-6">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => signOut({ redirectUrl: basePath || "/" })}
            className="text-slate-500 hover:text-slate-700"
          >
            Sign out
          </Button>
        </div>
      </div>
    </div>
  );
}
