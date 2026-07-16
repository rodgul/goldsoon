import { SignUp } from "@clerk/react";
import { publishableKeyFromHost } from "@clerk/react/internal";

const clerkPubKey = publishableKeyFromHost(
  window.location.hostname,
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY,
);
const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

/**
 * Doctor-specific sign-up page. After Clerk signup completes, the user is
 * redirected to /doctor/register-profile to fill in their professional details
 * and complete the registration (which creates the employees row + sets role).
 */
export default function DoctorSignUpPage() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-100 text-emerald-700 text-sm font-medium mb-4">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            Doctor Registration
          </div>
          <p className="text-slate-500 text-sm">
            Create your account, then complete your professional profile.
          </p>
        </div>
        <SignUp
          routing="path"
          path={`${basePath}/doctor/sign-up`}
          signInUrl={`${basePath}/sign-in`}
          forceRedirectUrl={`${basePath}/doctor/register-profile`}
          appearance={{
            variables: {
              colorPrimary: "hsl(160, 84%, 39%)",
            },
          }}
        />
      </div>
    </div>
  );
}
