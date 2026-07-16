import { SignUp } from "@clerk/react";

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

export default function PatientSignUp() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-gradient-to-br from-blue-50 to-slate-100 px-4">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <div className="flex items-center justify-center gap-2 mb-3">
            <img src={`${basePath}/logo.svg`} alt="HMS Logo" className="w-10 h-10" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">Patient Registration</h1>
          <p className="text-sm text-slate-500">
            Create your patient account for immediate access to your health portal.
          </p>
        </div>
        <SignUp
          routing="path"
          path={`${basePath}/patient/sign-up`}
          signInUrl={`${basePath}/sign-in`}
          forceRedirectUrl={`${basePath}/patient/register-profile`}
          appearance={{
            elements: {
              formButtonPrimary: "bg-blue-600 hover:bg-blue-700 text-white font-medium",
              footerActionLink: "text-blue-600 hover:text-blue-700 font-medium",
            },
          }}
        />
      </div>
    </div>
  );
}
