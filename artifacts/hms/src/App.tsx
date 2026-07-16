import { useEffect, useRef } from "react";
import { ClerkProvider, SignIn, SignUp, Show, useClerk, useUser } from "@clerk/react";
import { publishableKeyFromHost } from "@clerk/react/internal";
import { shadcn } from "@clerk/themes";
import { Switch, Route, useLocation, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";

import NotFound from "@/pages/not-found";
import Home from "@/pages/home";
import Dashboard from "@/pages/dashboard";
import Patients from "@/pages/patients";
import PatientDetail from "@/pages/patients/[id]";
import Employees from "@/pages/employees";
import Departments from "@/pages/departments";
import Pharmacy from "@/pages/pharmacy";
import Prescriptions from "@/pages/prescriptions";
import Laboratory from "@/pages/laboratory";
import Surgery from "@/pages/surgery";
import Inventory from "@/pages/inventory";
import Assets from "@/pages/assets";
import Accounting from "@/pages/accounting";
import Payroll from "@/pages/payroll";
import Vendors from "@/pages/vendors";
import Reports from "@/pages/reports";
import Notifications from "@/pages/notifications";
import Settings from "@/pages/settings";
import Accounts from "@/pages/accounts";

// Doctor portal pages
import DoctorSignUp from "@/pages/doctor/sign-up";
import DoctorRegisterProfile from "@/pages/doctor/register-profile";
import DoctorDashboard from "@/pages/doctor/dashboard";
import DoctorPatients from "@/pages/doctor/patients/index";
import DoctorPatientDetail from "@/pages/doctor/patients/[id]";
import DoctorMessages from "@/pages/doctor/messages";

// Patient portal pages
import PatientSignUp from "@/pages/patient/sign-up";
import PatientRegisterProfile from "@/pages/patient/register-profile";
import PatientDashboard from "@/pages/patient/dashboard";
import PatientRecords from "@/pages/patient/records";
import PatientAppointments from "@/pages/patient/appointments";
import PatientMessages from "@/pages/patient/messages";
import PatientBilling from "@/pages/patient/billing";

const queryClient = new QueryClient();

const clerkPubKey = publishableKeyFromHost(
  window.location.hostname,
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY
);
const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;
const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

function stripBase(path: string): string {
  return basePath && path.startsWith(basePath)
    ? path.slice(basePath.length) || "/"
    : path;
}

if (!clerkPubKey) {
  throw new Error("Missing VITE_CLERK_PUBLISHABLE_KEY in .env file");
}

const clerkAppearance = {
  theme: shadcn,
  cssLayerName: "clerk",
  options: {
    logoPlacement: "inside" as const,
    logoLinkUrl: basePath || "/",
    logoImageUrl: `${window.location.origin}${basePath}/logo.svg`,
  },
  variables: {
    colorPrimary: "hsl(200, 90%, 40%)",
    colorForeground: "hsl(222, 47%, 11%)",
    colorMutedForeground: "hsl(215, 16%, 47%)",
    colorDanger: "hsl(0, 84%, 60%)",
    colorBackground: "hsl(0, 0%, 100%)",
    colorInput: "hsl(214, 32%, 91%)",
    colorInputForeground: "hsl(222, 47%, 11%)",
    colorNeutral: "hsl(214, 32%, 91%)",
    fontFamily: "'Inter', system-ui, -apple-system, sans-serif",
    borderRadius: "0.5rem",
  },
  elements: {
    rootBox: "w-full flex justify-center",
    cardBox: "bg-white rounded-2xl w-[440px] max-w-full overflow-hidden shadow-lg border border-slate-200",
    card: "!shadow-none !border-0 !bg-transparent !rounded-none",
    footer: "!shadow-none !border-0 !bg-transparent !rounded-none",
    headerTitle: "text-slate-900 font-semibold tracking-tight",
    headerSubtitle: "text-slate-500",
    socialButtonsBlockButtonText: "text-slate-700 font-medium",
    formFieldLabel: "text-slate-700 font-medium",
    footerActionLink: "text-blue-600 hover:text-blue-700 font-medium",
    footerActionText: "text-slate-500",
    dividerText: "text-slate-400",
    identityPreviewEditButton: "text-blue-600 hover:text-blue-700",
    formFieldSuccessText: "text-green-600",
    alertText: "text-red-600",
    logoBox: "h-12 flex justify-center mb-4",
    logoImage: "h-12 w-auto",
    socialButtonsBlockButton: "border border-slate-200 hover:bg-slate-50",
    formButtonPrimary: "bg-blue-600 hover:bg-blue-700 text-white font-medium",
    formFieldInput: "bg-white border border-slate-200 rounded-md focus:ring-2 focus:ring-blue-600",
    footerAction: "bg-slate-50 border-t border-slate-100",
    dividerLine: "bg-slate-200",
    alert: "bg-red-50 border border-red-200 text-red-800",
    otpCodeFieldInput: "border-slate-200 focus:border-blue-600",
    formFieldRow: "gap-4",
    main: "px-8 py-8",
  },
};

function SignInPage() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-slate-50 px-4">
      <SignIn routing="path" path={`${basePath}/sign-in`} signUpUrl={`${basePath}/sign-up`} />
    </div>
  );
}

function SignUpPage() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-slate-50 px-4">
      <SignUp routing="path" path={`${basePath}/sign-up`} signInUrl={`${basePath}/sign-in`} />
    </div>
  );
}

/** Redirects a signed-in user to the appropriate portal based on their role. */
function SignedInRedirect() {
  const { isLoaded } = useUser();
  const role = useRole();
  if (!isLoaded) return null;
  if (role === "admin") return <Redirect to="/dashboard" />;
  if (role === "doctor") return <Redirect to="/doctor/dashboard" />;
  if (role === "patient") return <Redirect to="/patient/dashboard" />;
  // No role yet (newly signed-up user) — show landing page so they can
  // navigate to the right sign-up flow.
  return <Home />;
}

function HomeRedirect() {
  return (
    <>
      <Show when="signed-in">
        <SignedInRedirect />
      </Show>
      <Show when="signed-out">
        <Home />
      </Show>
    </>
  );
}

// Reads Clerk's publicMetadata.role, written only from the backend
// (see artifacts/api-server/src/middlewares/auth.ts) — never trust a
// client-side role value for anything beyond hiding/showing UI, since the
// API independently enforces role on every request.
function useRole(): string | undefined {
  const { user } = useUser();
  return (user?.publicMetadata as { role?: string } | undefined)?.role;
}

function AccessRestricted() {
  const { signOut } = useClerk();
  const role = useRole();
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-slate-50 px-4">
      <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-8 text-center shadow-sm">
        <h1 className="text-lg font-semibold text-slate-900 mb-2">Access restricted</h1>
        <p className="text-sm text-slate-500 mb-6">
          {role === "doctor"
            ? "This area is for Admins only. Head to the Doctor portal instead."
            : role === "patient"
            ? "This area is for Admins only. Head to the Patient portal instead."
            : "Your account doesn't have access to this area."}
        </p>
        {role === "doctor" && (
          <a
            href={`${basePath}/doctor/dashboard`}
            className="block text-sm font-medium text-emerald-600 hover:text-emerald-700 mb-4"
          >
            Go to Doctor portal →
          </a>
        )}
        {role === "patient" && (
          <a
            href={`${basePath}/patient/dashboard`}
            className="block text-sm font-medium text-blue-600 hover:text-blue-700 mb-4"
          >
            Go to Patient portal →
          </a>
        )}
        <button
          type="button"
          onClick={() => signOut({ redirectUrl: basePath || "/" })}
          className="text-sm font-medium text-blue-600 hover:text-blue-700"
        >
          Sign out
        </button>
      </div>
    </div>
  );
}

function ProtectedRoute({
  component: Component,
  requiredRole,
  ...rest
}: { component: any; path: string; requiredRole?: "admin" | "doctor" | "patient" }) {
  return (
    <Route {...rest}>
      <Show when="signed-in">
        <RoleGate requiredRole={requiredRole} component={Component} />
      </Show>
      <Show when="signed-out">
        <Redirect to="/" />
      </Show>
    </Route>
  );
}

function RoleGate({ requiredRole, component: Component }: { requiredRole?: "admin" | "doctor" | "patient"; component: any }) {
  const { isLoaded } = useUser();
  const role = useRole();
  if (!isLoaded) return null;
  if (requiredRole && role !== requiredRole) return <AccessRestricted />;
  return <Component />;
}

function ClerkQueryClientCacheInvalidator() {
  const { addListener } = useClerk();
  const qc = useQueryClient();
  const prevUserIdRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    const unsubscribe = addListener(({ user }) => {
      const userId = user?.id ?? null;
      if (
        prevUserIdRef.current !== undefined &&
        prevUserIdRef.current !== userId
      ) {
        qc.clear();
      }
      prevUserIdRef.current = userId;
    });
    return unsubscribe;
  }, [addListener, qc]);

  return null;
}

function ClerkProviderWithRoutes() {
  const [, setLocation] = useLocation();

  return (
    <ClerkProvider
      publishableKey={clerkPubKey}
      proxyUrl={clerkProxyUrl}
      appearance={clerkAppearance}
      signInUrl={`${basePath}/sign-in`}
      signUpUrl={`${basePath}/sign-up`}
      localization={{
        signIn: {
          start: {
            title: "HMS Access Portal",
            subtitle: "Sign in to the hospital management system",
          },
        },
        signUp: {
          start: {
            title: "Create Staff Account",
            subtitle: "Register for HMS access",
          },
        },
      }}
      routerPush={(to) => setLocation(stripBase(to))}
      routerReplace={(to) => setLocation(stripBase(to), { replace: true })}
    >
      <QueryClientProvider client={queryClient}>
        <ClerkQueryClientCacheInvalidator />
        <TooltipProvider>
          <Switch>
            <Route path="/" component={HomeRedirect} />
            <Route path="/sign-in/*?" component={SignInPage} />
            <Route path="/sign-up/*?" component={SignUpPage} />

            {/* Doctor portal — sign-up is public; register-profile requires sign-in */}
            <Route path="/doctor/sign-up/*?" component={DoctorSignUp} />
            <ProtectedRoute path="/doctor/register-profile" component={DoctorRegisterProfile} />
            <ProtectedRoute path="/doctor/dashboard" component={DoctorDashboard} requiredRole="doctor" />
            <ProtectedRoute path="/doctor/patients/:id" component={DoctorPatientDetail} requiredRole="doctor" />
            <ProtectedRoute path="/doctor/patients" component={DoctorPatients} requiredRole="doctor" />
            <ProtectedRoute path="/doctor/messages" component={DoctorMessages} requiredRole="doctor" />

            {/* Patient portal — sign-up is public; register-profile requires sign-in */}
            <Route path="/patient/sign-up/*?" component={PatientSignUp} />
            <ProtectedRoute path="/patient/register-profile" component={PatientRegisterProfile} />
            <ProtectedRoute path="/patient/dashboard" component={PatientDashboard} requiredRole="patient" />
            <ProtectedRoute path="/patient/records" component={PatientRecords} requiredRole="patient" />
            <ProtectedRoute path="/patient/appointments" component={PatientAppointments} requiredRole="patient" />
            <ProtectedRoute path="/patient/messages" component={PatientMessages} requiredRole="patient" />
            <ProtectedRoute path="/patient/billing" component={PatientBilling} requiredRole="patient" />

            {/* Hidden admin entry point — not linked from the landing page */}
            <Route path="/admin">
              <Show when="signed-in">
                <SignedInRedirect />
              </Show>
              <Show when="signed-out">
                <Redirect to="/sign-in" />
              </Show>
            </Route>

            {/* Admin portal */}
            <ProtectedRoute path="/dashboard" component={Dashboard} requiredRole="admin" />
            <ProtectedRoute path="/patients" component={Patients} requiredRole="admin" />
            <ProtectedRoute path="/patients/:id" component={PatientDetail} requiredRole="admin" />
            <ProtectedRoute path="/employees" component={Employees} requiredRole="admin" />
            <ProtectedRoute path="/departments" component={Departments} requiredRole="admin" />
            <ProtectedRoute path="/pharmacy" component={Pharmacy} requiredRole="admin" />
            <ProtectedRoute path="/prescriptions" component={Prescriptions} requiredRole="admin" />
            <ProtectedRoute path="/laboratory" component={Laboratory} requiredRole="admin" />
            <ProtectedRoute path="/surgery" component={Surgery} requiredRole="admin" />
            <ProtectedRoute path="/inventory" component={Inventory} requiredRole="admin" />
            <ProtectedRoute path="/assets" component={Assets} requiredRole="admin" />
            <ProtectedRoute path="/accounting" component={Accounting} requiredRole="admin" />
            <ProtectedRoute path="/payroll" component={Payroll} requiredRole="admin" />
            <ProtectedRoute path="/vendors" component={Vendors} requiredRole="admin" />
            <ProtectedRoute path="/reports" component={Reports} requiredRole="admin" />
            <ProtectedRoute path="/notifications" component={Notifications} requiredRole="admin" />
            <ProtectedRoute path="/settings" component={Settings} requiredRole="admin" />
            <ProtectedRoute path="/accounts" component={Accounts} requiredRole="admin" />
            
            <Route component={NotFound} />
          </Switch>
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
    </ClerkProvider>
  );
}

function App() {
  return (
    <WouterRouter base={basePath}>
      <ClerkProviderWithRoutes />
    </WouterRouter>
  );
}

export default App;
