"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  FileText,
  ShieldCheck,
  Zap,
  Users,
  Activity,
  Calendar,
  Lock,
  ArrowRight,
  ClipboardList,
  Sparkles,
  PhoneCall,
  CheckCircle2,
  FileSignature,
  FileCheck2,
  Menu,
  X,
} from "lucide-react";

export default function Home() {
  // Mobile navigation state
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Pricing calculator state
  const [patientsCount, setPatientsCount] = useState(500);
  const [activeTab, setActiveTab] = useState("patient");
  const [contactSubmitted, setContactSubmitted] = useState(false);

  // Pricing formula: base $49 + $0.15 per patient above 100
  const calculatedPrice = Math.round(
    patientsCount <= 100 ? 49 : 49 + (patientsCount - 100) * 0.15
  );

  const contactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setContactSubmitted(true);
  };

  const featureTabs = [
    {
      id: "patient",
      title: "Patient Experience",
      icon: Users,
      headline: "Frictionless digital onboarding",
      description:
        "Patients fill out forms, upload insurance cards, and sign clinical consents from any mobile or desktop device. No downloads or portal logins required.",
      points: [
        "Single-use secure link per appointment",
        "Mobile-first responsive design",
        "Intelligent auto-saving progress tracker",
        "Digital signature pad for consent documents",
      ],
      previewContent: (
        <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-teal-500/10 flex items-center justify-center text-teal-600 dark:text-teal-400">
                <ClipboardList className="w-4 h-4" />
              </div>
              <div>
                <h4 className="font-semibold text-sm text-slate-800 dark:text-slate-200">Standard Dental Intake</h4>
                <p className="text-xs text-slate-400">Step 3 of 5: Symptoms & History</p>
              </div>
            </div>
            <span className="text-xs font-semibold px-2 py-1 bg-teal-100 dark:bg-teal-900/40 text-teal-800 dark:text-teal-300 rounded-full">
              60% Completed
            </span>
          </div>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">What is your primary concern?</label>
              <input
                type="text"
                disabled
                placeholder="Tooth pain on lower left molar"
                className="w-full text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-700 dark:text-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">Current Pain Level (0-10)</label>
              <div className="flex justify-between gap-1">
                {[2, 4, 6, 8, 10].map((num) => (
                  <span
                    key={num}
                    className={`flex-1 text-center py-1 text-xs font-semibold rounded-md border ${
                      num === 6
                        ? "bg-teal-500 border-teal-500 text-white"
                        : "bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-500"
                    }`}
                  >
                    {num}
                  </span>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">Drug or Food Allergies</label>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-red-100 dark:bg-red-950/40 text-red-800 dark:text-red-400 border border-red-200/50 dark:border-red-900/30">
                Allergic to Penicillin
              </span>
            </div>
          </div>
        </div>
      ),
    },
    {
      id: "dashboard",
      title: "Clinic Dashboard",
      icon: ClipboardList,
      headline: "Complete practice synchronization",
      description:
        "Receptionists and clinical coordinators can monitor the intake queue in real time, check verified insurance statuses, and manage outstanding documents.",
      points: [
        "Live queue sorting by appointment time",
        "Clear indicators for completed/missing documents",
        "Manual SMS/Email nudge reminders in one click",
        "Audit logs for changes and submissions",
      ],
      previewContent: (
        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-6 text-slate-200 shadow-xl">
          <div className="flex justify-between items-center mb-4">
            <h4 className="font-semibold text-sm">Today's Intake Queue</h4>
            <div className="w-2.5 h-2.5 rounded-full bg-teal-500 animate-pulse"></div>
          </div>
          <div className="space-y-3">
            {[
              { name: "Sarah Jenkins", time: "10:00 AM", status: "Completed", color: "text-emerald-400 bg-emerald-950/40" },
              { name: "John Doe", time: "11:30 AM", status: "Missing Insurance", color: "text-amber-400 bg-amber-950/40" },
              { name: "Emily Davis", time: "01:15 PM", status: "Not Started", color: "text-rose-400 bg-rose-950/40" },
            ].map((pt, i) => (
              <div key={i} className="flex justify-between items-center p-2.5 bg-slate-900 border border-slate-800 rounded-lg text-xs">
                <div>
                  <p className="font-semibold">{pt.name}</p>
                  <p className="text-[10px] text-slate-500">{pt.time}</p>
                </div>
                <span className={`px-2 py-0.5 rounded-full font-medium ${pt.color}`}>
                  {pt.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      ),
    },
    {
      id: "ai",
      title: "Doctor Dashboard & AI",
      icon: Sparkles,
      headline: "AI Patient Summary Generator",
      description:
        "The system scans comprehensive answers, filters history, and generates a structured clinical brief for doctors to review in 15 seconds before walking into the operatory.",
      points: [
        "Synthesizes patient's main concerns",
        "Flags medical history conditions (e.g. Diabetes, Hypertension)",
        "Highlights drug allergies in bold warning logs",
        "Provides clear prep checklists before the appointment",
      ],
      previewContent: (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 text-slate-300 shadow-xl">
          <div className="flex items-center gap-2 mb-3">
            <Sparkles className="w-4 h-4 text-teal-400" />
            <h4 className="font-semibold text-xs text-white uppercase tracking-wider">AI Patient Intake Summary</h4>
          </div>
          <div className="space-y-3 text-xs leading-relaxed">
            <div>
              <span className="font-semibold text-teal-400 block mb-0.5">Main Concern</span>
              <p className="text-slate-300">Dental implant consultation for missing lower left molar.</p>
            </div>
            <div>
              <span className="font-semibold text-teal-400 block mb-0.5">Medical Conditions & Meds</span>
              <p className="text-slate-300">Type 2 Diabetes (Managed on Metformin). Prefers morning appointments due to glucose schedule.</p>
            </div>
            <div className="p-2 bg-red-950/30 border border-red-900/50 rounded-lg">
              <span className="font-semibold text-red-400 block mb-0.5">⚠️ Allergies & Alerts</span>
              <p className="text-red-300">Severe Penicillin Allergy (causes hives/dyspnea).</p>
            </div>
          </div>
        </div>
      ),
    },
    {
      id: "automation",
      title: "Automation Engine",
      icon: Zap,
      headline: "Zero-effort communications workflow",
      description:
        "Configure trigger-action pathways that coordinate forms, text nudges, notifications, and verification logs automatically.",
      points: [
        "Auto-generate link on appointment scheduling",
        "Send automatic reminders 24 hours prior to visit",
        "Instantly flag completed status to receptionist queue",
        "Post-visit document exports for patient charting",
      ],
      previewContent: (
        <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm text-xs space-y-4">
          <h4 className="font-semibold text-slate-800 dark:text-slate-200">Active Workflow Triggers</h4>
          <div className="space-y-3">
            <div className="flex gap-3">
              <div className="flex flex-col items-center">
                <div className="w-6 h-6 rounded-full bg-teal-500 text-white flex items-center justify-center font-bold">1</div>
                <div className="w-0.5 h-6 bg-slate-200 dark:bg-slate-800 my-1"></div>
              </div>
              <div>
                <p className="font-semibold text-slate-800 dark:text-slate-200">Appt Created</p>
                <p className="text-slate-400 text-[10px]">Triggers secure SMS intake form request.</p>
              </div>
            </div>
            <div className="flex gap-3">
              <div className="flex flex-col items-center">
                <div className="w-6 h-6 rounded-full bg-teal-500 text-white flex items-center justify-center font-bold">2</div>
                <div className="w-0.5 h-6 bg-slate-200 dark:bg-slate-800 my-1"></div>
              </div>
              <div>
                <p className="font-semibold text-slate-800 dark:text-slate-200">24-Hour Reminder</p>
                <p className="text-slate-400 text-[10px]">Nudges John Doe for missing insurance verification.</p>
              </div>
            </div>
            <div className="flex gap-3">
              <div className="flex flex-col items-center">
                <div className="w-6 h-6 rounded-full bg-teal-500 text-white flex items-center justify-center font-bold">3</div>
              </div>
              <div>
                <p className="font-semibold text-slate-800 dark:text-slate-200">On Complete</p>
                <p className="text-slate-400 text-[10px]">Generates AI summary & notifies clinic queue.</p>
              </div>
            </div>
          </div>
        </div>
      ),
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans selection:bg-teal-500/20 selection:text-teal-600">
      
      {/* Navigation */}
      <header className="sticky top-0 z-50 w-full border-b border-slate-200/50 dark:border-slate-800/40 bg-white/70 dark:bg-slate-950/70 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-teal-600 flex items-center justify-center text-white shadow-md shadow-teal-600/20">
              <Activity className="w-5 h-5" />
            </div>
            <span className="font-bold text-lg tracking-tight bg-gradient-to-r from-teal-600 to-sky-600 bg-clip-text text-transparent">
              IntakeFlow
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a href="#features" className="hover:text-teal-600 transition-colors">Features</a>
            <a href="#security" className="hover:text-teal-600 transition-colors">Security</a>
            <a href="#pricing" className="hover:text-teal-600 transition-colors">Pricing</a>
            <a href="#contact" className="hover:text-teal-600 transition-colors">Contact</a>
          </nav>

          <div className="hidden md:flex items-center gap-4">
            <Link
              href="/login"
              className="text-sm font-semibold text-slate-700 dark:text-slate-200 hover:text-teal-600 px-4 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-900 transition"
            >
              Clinic Login
            </Link>
            <Link
              href="/intake/sarah-implant-token-xyz123"
              className="text-sm font-semibold bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 rounded-lg shadow-sm hover:shadow-md transition"
            >
              Try Demo Intake
            </Link>
          </div>

          {/* Hamburger Menu Toggle Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-900 text-slate-600 dark:text-slate-350 cursor-pointer"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile Navigation Drawer Overlay */}
        {mobileMenuOpen && (
          <div className="md:hidden border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-6 py-4 space-y-4 shadow-lg animate-in fade-in slide-in-from-top-2 duration-200">
            <a
              href="#features"
              onClick={() => setMobileMenuOpen(false)}
              className="block text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-teal-600 transition"
            >
              Features
            </a>
            <a
              href="#security"
              onClick={() => setMobileMenuOpen(false)}
              className="block text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-teal-600 transition"
            >
              Security
            </a>
            <a
              href="#pricing"
              onClick={() => setMobileMenuOpen(false)}
              className="block text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-teal-600 transition"
            >
              Pricing
            </a>
            <a
              href="#contact"
              onClick={() => setMobileMenuOpen(false)}
              className="block text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-teal-600 transition"
            >
              Contact
            </a>
            <div className="pt-3 border-t border-slate-100 dark:border-slate-850 flex flex-col gap-2">
              <Link
                href="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full text-center py-2 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg transition"
              >
                Clinic Login
              </Link>
              <Link
                href="/intake/sarah-implant-token-xyz123"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full text-center py-2 text-sm font-semibold bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition"
              >
                Try Demo Intake
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-20 pb-24 md:pt-28 md:pb-32 bg-radial-gradient">
        <div className="absolute top-0 right-1/4 w-[400px] h-[400px] bg-teal-500/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute bottom-12 left-1/4 w-[350px] h-[350px] bg-sky-500/10 rounded-full blur-3xl pointer-events-none"></div>

        <div className="max-w-7xl mx-auto px-6 grid md:grid-cols-12 gap-12 items-center">
          <div className="md:col-span-7 space-y-6 text-left">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-teal-50 dark:bg-teal-950/40 text-teal-800 dark:text-teal-400 border border-teal-200/50 dark:border-teal-900/30">
              <Sparkles className="w-3.5 h-3.5" /> Next-Gen AI Intake SaaS
            </div>
            <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight leading-none text-slate-900 dark:text-white">
              Automate patient onboarding from{" "}
              <span className="bg-gradient-to-r from-teal-600 to-sky-500 bg-clip-text text-transparent">
                first form to first visit.
              </span>
            </h1>
            <p className="text-base sm:text-lg text-slate-500 dark:text-slate-400 max-w-2xl">
              An AI-powered patient intake system that securely collects patient medical history, uploads files, verifies insurance, and creates structured clinical summaries for doctors before appointments.
            </p>
            <div className="flex flex-wrap gap-4 pt-2">
              <Link
                href="/intake/sarah-implant-token-xyz123"
                className="inline-flex items-center gap-2 font-semibold bg-teal-600 hover:bg-teal-700 text-white px-6 py-3 rounded-xl shadow-md hover:shadow-lg shadow-teal-600/10 transition"
              >
                Start Demo Intake <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center justify-center font-semibold bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-800 px-6 py-3 rounded-xl transition"
              >
                Access Clinic Dashboard
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-6 pt-8 border-t border-slate-200/60 dark:border-slate-800/60 max-w-lg">
              <div>
                <p className="text-2xl font-bold text-slate-900 dark:text-white">94%</p>
                <p className="text-xs text-slate-400 uppercase font-semibold">Completion Rate</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-900 dark:text-white">&lt; 8 mins</p>
                <p className="text-xs text-slate-400 uppercase font-semibold">Avg Fill Time</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-900 dark:text-white">100%</p>
                <p className="text-xs text-slate-400 uppercase font-semibold">HIPAA Compliant</p>
              </div>
            </div>
          </div>

          <div className="md:col-span-5 relative">
            <div className="relative z-10 w-full rounded-2xl shadow-2xl overflow-hidden bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <div className="bg-slate-50 dark:bg-slate-950 px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 rounded-full bg-red-400"></div>
                <div className="w-2.5 h-2.5 rounded-full bg-yellow-400"></div>
                <div className="w-2.5 h-2.5 rounded-full bg-green-400"></div>
                <span className="text-[10px] text-slate-400 font-mono ml-4">intakeflow.ai/dashboard</span>
              </div>
              <div className="p-4 bg-slate-50 dark:bg-slate-900 space-y-4">
                {/* Simulated dashboard items */}
                <div className="flex justify-between items-center p-3 bg-white dark:bg-slate-950 border border-slate-100 dark:border-slate-800/80 rounded-xl shadow-xs">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-teal-100 dark:bg-teal-950 flex items-center justify-center text-teal-600 dark:text-teal-400 font-semibold text-sm">
                      SJ
                    </div>
                    <div>
                      <p className="font-semibold text-xs text-slate-800 dark:text-slate-200">Sarah Jenkins</p>
                      <p className="text-[10px] text-slate-400">Dental implant consultation</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="px-2 py-0.5 text-[9px] font-semibold bg-teal-100 dark:bg-teal-900 text-teal-800 dark:text-teal-200 rounded-full">
                      Ready for Doctor
                    </span>
                    <p className="text-[9px] text-slate-400 mt-1">Summary Generated</p>
                  </div>
                </div>

                <div className="p-3 bg-white dark:bg-slate-950 border border-slate-100 dark:border-slate-800/80 rounded-xl shadow-xs space-y-2">
                  <div className="flex justify-between items-center pb-2 border-b border-slate-100 dark:border-slate-850">
                    <span className="text-[10px] font-bold text-slate-400 uppercase">AI Clinical Summary</span>
                    <span className="text-[9px] font-semibold text-rose-500 px-1.5 py-0.5 bg-rose-50 dark:bg-rose-950 rounded-full">
                      ⚠️ Medical Alert
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 leading-normal">
                    <strong>Allergies:</strong> Allergic to Penicillin (severe: hives).<br />
                    <strong>Conditions:</strong> Type 2 Diabetes managed on Metformin.<br />
                    <strong>Concern:</strong> Lost lower left molar, seeks implant check.
                  </p>
                </div>

                <div className="flex justify-between items-center p-3 bg-white dark:bg-slate-950 border border-slate-100 dark:border-slate-800/80 rounded-xl shadow-xs">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-amber-100 dark:bg-amber-950 flex items-center justify-center text-amber-600 dark:text-amber-400 font-semibold text-sm">
                      JD
                    </div>
                    <div>
                      <p className="font-semibold text-xs text-slate-800 dark:text-slate-200">John Doe</p>
                      <p className="text-[10px] text-slate-400">Routine Cleaning</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="px-2 py-0.5 text-[9px] font-semibold bg-amber-100 dark:bg-amber-900 text-amber-800 dark:text-amber-200 rounded-full">
                      Missing Info
                    </span>
                    <p className="text-[9px] text-amber-600 dark:text-amber-400 mt-1 cursor-pointer hover:underline">
                      Send SMS Reminder
                    </p>
                  </div>
                </div>
              </div>
            </div>
            <div className="absolute -bottom-6 -left-6 w-32 h-32 bg-sky-400/20 rounded-full blur-2xl pointer-events-none"></div>
            <div className="absolute -top-6 -right-6 w-24 h-24 bg-teal-400/20 rounded-full blur-2xl pointer-events-none"></div>
          </div>
        </div>
      </section>

      {/* Target Practices Section */}
      <section className="py-12 bg-slate-100 dark:bg-slate-900/50 border-y border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-6 text-center">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-6">Designed For Diverse Practices</p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 max-w-4xl mx-auto">
            {["Dental Clinics", "Medical Clinics", "Hospitals", "Specialty Practices"].map((practice, idx) => (
              <div
                key={idx}
                className="flex items-center justify-center gap-2.5 p-4 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800/80 rounded-xl shadow-xs text-slate-700 dark:text-slate-200 font-semibold text-sm"
              >
                <CheckCircle2 className="w-4.5 h-4.5 text-teal-600" />
                {practice}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Tabs Section */}
      <section id="features" className="py-24 max-w-7xl mx-auto px-6 text-center">
        <div className="space-y-4 mb-16">
          <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Built as an AI-powered operating workflow.
          </h2>
          <p className="text-slate-500 dark:text-slate-400 max-w-2xl mx-auto">
            Move beyond static PDF intake forms. Set up custom triggers, let patients speak responses, upload cards, and let AI summarize clinical records instantly.
          </p>
        </div>

        {/* Tab Buttons */}
        <div className="flex flex-wrap justify-center gap-3 mb-12">
          {featureTabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold transition border ${
                  activeTab === tab.id
                    ? "bg-teal-600 border-teal-600 text-white shadow-md"
                    : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:bg-slate-100 text-slate-700 dark:text-slate-300"
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.title}
              </button>
            );
          })}
        </div>

        {/* Tab Content Display */}
        {featureTabs.map(
          (tab) =>
            activeTab === tab.id && (
              <motion.div
                key={tab.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                className="grid md:grid-cols-2 gap-12 text-left items-center p-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-sm"
              >
                <div className="space-y-6">
                  <h3 className="text-2xl md:text-3xl font-bold text-slate-900 dark:text-white">{tab.headline}</h3>
                  <p className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed">{tab.description}</p>
                  <ul className="space-y-3">
                    {tab.points.map((pt, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300 font-medium">
                        <CheckCircle2 className="w-4.5 h-4.5 text-teal-600 mt-0.5 shrink-0" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="flex justify-center">{tab.previewContent}</div>
              </motion.div>
            )
        )}
      </section>

      {/* Security & HIPAA Section */}
      <section id="security" className="py-24 bg-slate-900 text-white relative">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,#0f766e20,transparent)]"></div>
        <div className="max-w-7xl mx-auto px-6 relative z-10 grid md:grid-cols-12 gap-12 items-center">
          <div className="md:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-teal-950 text-teal-400 border border-teal-900/50">
              <Lock className="w-3.5 h-3.5" /> Security & Privacy First
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white leading-tight">
              Fully HIPAA Compliant & Highly Secure Architecture
            </h2>
            <p className="text-slate-400 text-sm leading-relaxed">
              We understand that patient data is highly sensitive. IntakeFlow AI is built from the ground up to support modern safety standards, ensuring that patient health information (PHI) remains private.
            </p>
            <div className="grid sm:grid-cols-2 gap-6 pt-4">
              <div className="flex gap-3">
                <ShieldCheck className="w-8 h-8 text-teal-400 shrink-0" />
                <div>
                  <h4 className="font-semibold text-sm">E2E Encryption</h4>
                  <p className="text-xs text-slate-400 mt-1">Data is encrypted both in transit (TLS 1.3) and at rest (AES-256).</p>
                </div>
              </div>
              <div className="flex gap-3">
                <FileSignature className="w-8 h-8 text-teal-400 shrink-0" />
                <div>
                  <h4 className="font-semibold text-sm">Signed Audit Trails</h4>
                  <p className="text-xs text-slate-400 mt-1">All database reads/writes of patient profiles create signed audits.</p>
                </div>
              </div>
              <div className="flex gap-3">
                <FileCheck2 className="w-8 h-8 text-teal-400 shrink-0" />
                <div>
                  <h4 className="font-semibold text-sm">Consent Validation</h4>
                  <p className="text-xs text-slate-400 mt-1">Electronic signatures are sealed with verified timestamps.</p>
                </div>
              </div>
              <div className="flex gap-3">
                <Lock className="w-8 h-8 text-teal-400 shrink-0" />
                <div>
                  <h4 className="font-semibold text-sm">BAA Signed ready</h4>
                  <p className="text-xs text-slate-400 mt-1">We sign Business Associate Agreements (BAA) for enterprise clients.</p>
                </div>
              </div>
            </div>
          </div>
          <div className="md:col-span-6 flex justify-center">
            <div className="border border-slate-800 bg-slate-950/60 p-8 rounded-3xl max-w-sm space-y-6">
              <div className="w-16 h-16 rounded-2xl bg-teal-500/10 flex items-center justify-center text-teal-400 shadow-inner">
                <ShieldCheck className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-bold text-white">Our Security Guarantee</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                IntakeFlow AI complies with the Health Insurance Portability and Accountability Act (HIPAA). All medical records, insurance documents, and demographic profiles undergo strict access-control checks.
              </p>
              <div className="pt-2 flex gap-4 text-xs font-semibold text-teal-400">
                <span>✓ SOC2 Type II Certified</span>
                <span>✓ HIPAA Ready</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Calculator Section */}
      <section id="pricing" className="py-24 max-w-7xl mx-auto px-6 text-center">
        <div className="space-y-4 mb-16">
          <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Simple, Volume-Based SaaS Pricing
          </h2>
          <p className="text-slate-500 dark:text-slate-400 max-w-2xl mx-auto">
            Select your monthly patient volume and get a clean transparent price estimate. All tiers include full AI features.
          </p>
        </div>

        <div className="max-w-3xl mx-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 rounded-3xl shadow-sm text-left grid md:grid-cols-12 gap-8 items-center">
          <div className="md:col-span-7 space-y-6">
            <div>
              <label className="block text-sm font-bold text-slate-600 dark:text-slate-300 mb-2">
                Estimated Monthly Patients: <span className="text-teal-600 text-lg">{patientsCount}</span>
              </label>
              <input
                type="range"
                min="100"
                max="5000"
                step="50"
                value={patientsCount}
                onChange={(e) => setPatientsCount(parseInt(e.target.value))}
                className="w-full h-2 bg-slate-200 dark:bg-slate-800 rounded-lg appearance-none cursor-pointer accent-teal-600"
              />
              <div className="flex justify-between text-[10px] text-slate-400 font-semibold pt-1">
                <span>100 patients</span>
                <span>2,500</span>
                <span>5,000 patients</span>
              </div>
            </div>

            <div className="space-y-2 text-xs text-slate-500 dark:text-slate-400">
              <p className="font-semibold text-slate-800 dark:text-slate-200 text-sm">Included in all plans:</p>
              <div className="grid grid-cols-2 gap-2">
                <span className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-teal-600" /> Unlimited forms</span>
                <span className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-teal-600" /> AI Patient Summaries</span>
                <span className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-teal-600" /> Custom Form Builder</span>
                <span className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-teal-600" /> Signed consents</span>
              </div>
            </div>
          </div>

          <div className="md:col-span-5 border-t md:border-t-0 md:border-l border-slate-200 dark:border-slate-800 pt-6 md:pt-0 md:pl-8 text-center space-y-4">
            <span className="text-xs uppercase font-bold text-slate-400 tracking-widest block">Estimated Cost</span>
            <div className="flex items-baseline justify-center gap-1">
              <span className="text-5xl font-extrabold text-slate-900 dark:text-white">${calculatedPrice}</span>
              <span className="text-sm font-semibold text-slate-400">/month</span>
            </div>
            <p className="text-[10px] text-slate-400 font-medium">Billed monthly. Cancel anytime.</p>
            <Link
              href="/login"
              className="block w-full text-center font-semibold bg-teal-600 hover:bg-teal-700 text-white px-4 py-2.5 rounded-xl transition shadow-sm"
            >
              Get Started Free
            </Link>
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section id="contact" className="py-24 bg-slate-100 dark:bg-slate-900/50 border-t border-slate-200 dark:border-slate-800">
        <div className="max-w-4xl mx-auto px-6 text-center space-y-12">
          <div className="space-y-4">
            <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Talk to Our Healthcare Integration Team
            </h2>
            <p className="text-slate-500 dark:text-slate-400 max-w-xl mx-auto text-sm">
              Have questions about EHR integration, customized clinic fields, or specialized hospital onboarding? Let's connect.
            </p>
          </div>

          {contactSubmitted ? (
            <div className="bg-white dark:bg-slate-950 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 max-w-md mx-auto space-y-4">
              <div className="w-12 h-12 rounded-full bg-emerald-100 dark:bg-emerald-950 flex items-center justify-center text-emerald-600 dark:text-emerald-400 mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold">Message Received!</h3>
              <p className="text-xs text-slate-500">
                A clinic specialist will reach out to you at the email provided within 12 business hours.
              </p>
            </div>
          ) : (
            <form onSubmit={contactSubmit} className="max-w-md mx-auto bg-white dark:bg-slate-950 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 text-left space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Practice Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Apex Dental"
                    className="w-full text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Contact Name</label>
                  <input
                    type="text"
                    required
                    placeholder="Dr. John"
                    className="w-full text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">Clinic Email Address</label>
                <input
                  type="email"
                  required
                  placeholder="contact@apexdental.com"
                  className="w-full text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">Brief details on your needs</label>
                <textarea
                  rows={3}
                  placeholder="How can we help your clinic onboarding?"
                  className="w-full text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2"
                ></textarea>
              </div>
              <button
                type="submit"
                className="w-full text-center font-semibold bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 rounded-xl text-xs transition"
              >
                Send Request
              </button>
            </form>
          )}
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-xs text-slate-400 font-medium">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-teal-600 flex items-center justify-center text-white font-bold">
              <Activity className="w-4 h-4" />
            </div>
            <span className="font-bold text-slate-700 dark:text-slate-200">IntakeFlow</span>
          </div>
          <div className="flex items-center gap-6 flex-wrap justify-center">
            <span>© 2026 IntakeFlow Inc. All rights reserved.</span>
            <a href="#" className="hover:text-teal-600">Privacy Policy</a>
            <a href="#" className="hover:text-teal-600">Terms of Service</a>
            <span className="text-slate-300 dark:text-slate-700">|</span>
            <a
              href="https://www.medclinicx.com/"
              target="_blank"
              rel="noreferrer"
              className="hover:text-teal-600 dark:hover:text-teal-400 font-semibold hover:underline"
            >
              Healthcare system by Med Clinic X
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
