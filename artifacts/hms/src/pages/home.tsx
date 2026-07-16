import { Link } from "wouter";
import { Show } from "@clerk/react";
import {
  Heart,
  Users,
  ClipboardList,
  BarChart3,
  Shield,
  Zap,
  ArrowRight,
  Stethoscope,
  UserRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

const features = [
  { icon: Heart, title: "Patient Management", desc: "Complete patient records, vitals tracking, admission & discharge workflows." },
  { icon: Users, title: "Staff & Scheduling", desc: "Doctor profiles, department management, and employee records all in one place." },
  { icon: ClipboardList, title: "Clinical Tools", desc: "Prescriptions, lab reports, surgery scheduling, and pharmacy inventory." },
  { icon: BarChart3, title: "Finance & Payroll", desc: "Accounting entries, payroll processing, and detailed financial reports." },
  { icon: Shield, title: "Role-Based Access", desc: "Admin, Doctor, and Patient portals — each with exactly the right level of access." },
  { icon: Zap, title: "Real-Time Updates", desc: "Live data across all modules with instant sync between roles." },
];

export default function Home() {
  return (
    <div className="min-h-[100dvh] bg-white flex flex-col">
      {/* Nav */}
      <nav className="sticky top-0 z-10 bg-white/90 backdrop-blur-sm border-b border-slate-100">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <img src={`${basePath}/logo.svg`} alt="HMS Logo" className="w-8 h-8" />
            <span className="font-bold text-xl text-slate-900 tracking-tight">Nexus HMS</span>
          </div>
          <div className="flex items-center gap-3">
            <Show when="signed-out">
              <Button variant="ghost" size="sm" asChild>
                <Link href="/sign-in">Sign In</Link>
              </Button>
            </Show>
            <Show when="signed-in">
              <Button size="sm" asChild className="bg-slate-900 hover:bg-slate-700">
                <Link href="/">Dashboard</Link>
              </Button>
            </Show>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="flex-1 flex flex-col items-center justify-center px-6 py-20 text-center">
        <div className="inline-flex items-center gap-2 bg-blue-50 text-blue-700 text-xs font-semibold px-3 py-1.5 rounded-full mb-6 border border-blue-100">
          <Zap className="w-3 h-3" /> Full-stack Hospital Management System
        </div>
        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-slate-900 leading-tight max-w-3xl tracking-tight">
          Healthcare operations,{" "}
          <span className="text-blue-600">simplified.</span>
        </h1>
        <p className="mt-6 text-lg text-slate-500 max-w-2xl leading-relaxed">
          Nexus HMS brings Admins, Doctors, and Patients into one unified platform — 
          with role-specific portals and real-time data across all care workflows.
        </p>

        {/* CTAs */}
        <div className="mt-10 flex flex-col sm:flex-row gap-4 items-center justify-center">
          <Show when="signed-out">
            {/* Doctor — sign up + sign in */}
            <div className="flex flex-col items-center gap-2">
              <Button size="lg" asChild className="gap-2 px-6 bg-emerald-600 hover:bg-emerald-700 text-white">
                <Link href="/doctor/sign-up">
                  <Stethoscope className="w-4 h-4" />
                  Doctor Sign Up
                </Link>
              </Button>
              <Link href="/sign-in" className="text-xs text-emerald-700 hover:underline">
                Already have a doctor account? Sign in →
              </Link>
            </div>
            {/* Patient — sign up + sign in */}
            <div className="flex flex-col items-center gap-2">
              <Button size="lg" variant="outline" asChild className="gap-2 px-6 border-blue-200 text-blue-700 hover:bg-blue-50">
                <Link href="/patient/sign-up">
                  <UserRound className="w-4 h-4" />
                  Patient Sign Up
                </Link>
              </Button>
              <Link href="/sign-in" className="text-xs text-blue-600 hover:underline">
                Already have a patient account? Sign in →
              </Link>
            </div>
          </Show>
          <Show when="signed-in">
            <Button size="lg" asChild className="bg-blue-600 hover:bg-blue-700 gap-2 px-6">
              <Link href="/">
                Go to Dashboard <ArrowRight className="w-4 h-4" />
              </Link>
            </Button>
          </Show>
        </div>

        {/* Role pills */}
        <Show when="signed-out">
          <div className="mt-8 flex flex-wrap gap-3 justify-center text-sm">
            <span className="flex items-center gap-1.5 bg-slate-100 text-slate-600 px-3 py-1.5 rounded-full">
              <Shield className="w-3.5 h-3.5" /> Admins — full hospital management
            </span>
            <span className="flex items-center gap-1.5 bg-emerald-50 text-emerald-700 px-3 py-1.5 rounded-full border border-emerald-100">
              <Stethoscope className="w-3.5 h-3.5" /> Doctors — patient data &amp; clinical tools
            </span>
            <span className="flex items-center gap-1.5 bg-blue-50 text-blue-700 px-3 py-1.5 rounded-full border border-blue-100">
              <UserRound className="w-3.5 h-3.5" /> Patients — records, appointments &amp; messages
            </span>
          </div>
        </Show>
      </section>

      {/* Features */}
      <section className="bg-slate-50 border-t border-slate-100 py-16 px-6">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-2xl font-bold text-slate-900 text-center mb-10">Everything a hospital needs</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((f) => (
              <div key={f.title} className="bg-white rounded-xl p-6 border border-slate-200 hover:shadow-md transition-shadow">
                <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center mb-4">
                  <f.icon className="w-5 h-5 text-blue-600" />
                </div>
                <h3 className="font-semibold text-slate-800 mb-1">{f.title}</h3>
                <p className="text-sm text-slate-500 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-100 py-6 px-6 text-center text-sm text-slate-400">
        © {new Date().getFullYear()} Nexus HMS · Built with React + Express + PostgreSQL
      </footer>
    </div>
  );
}
