"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Activity,
  User,
  Users,
  Calendar,
  ShieldCheck,
  FileText,
  Settings,
  Bell,
  Sparkles,
  ClipboardCheck,
  Search,
  MessageSquare,
  Mail,
  AlertTriangle,
  CheckCircle,
  XCircle,
  FileSignature,
  FileBadge,
  Loader2,
  LogOut,
  Sliders,
  Star,
  ThumbsUp,
  AlertCircle,
  TrendingUp,
  Layers,
  Clock,
  Printer,
  ChevronRight,
  RefreshCw,
  Image as ImageIcon,
  Menu,
  X,
} from "lucide-react";
import {
  getDashboardData,
  triggerManualReminder,
  updateInsuranceStatus,
  toggleAutomationRule,
  updateClinicBranding,
} from "@/app/clinic/actions";
import { logoutAction } from "@/app/login/actions";

export default function ClinicDashboard() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);

  // Tabs: "receptionist" | "doctor" | "analytics" | "automation" | "settings" | "audit"
  const [activeTab, setActiveTab] = useState<"receptionist" | "doctor" | "analytics" | "automation" | "settings" | "audit">("receptionist");

  // Selected patient for clinical view
  const [selectedApptId, setSelectedApptId] = useState<string | null>(null);

  // Search filter
  const [searchQuery, setSearchQuery] = useState("");

  // Mobile menu drawer state
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // White label config states
  const [clinicName, setClinicName] = useState("");
  const [clinicAddress, setClinicAddress] = useState("");
  const [clinicPhone, setClinicPhone] = useState("");
  const [clinicLogo, setClinicLogo] = useState("");
  const [clinicColor, setClinicColor] = useState("#0f766e");
  const [savingSettings, setSavingSettings] = useState(false);

  // Quick message template trigger rule config
  const [selectedRuleId, setSelectedRuleId] = useState<string | null>(null);
  const [activeTemplateText, setActiveTemplateText] = useState("");

  // Load dashboard dataset
  const loadDashboard = async () => {
    setLoading(true);
    const res = await getDashboardData();
    if (res.success) {
      setData(res);
      const appts = res.appointments;
      
      // Auto select first completed appointment for doctor review
      const completed = appts.filter((a: any) => a.intakeStatus === "COMPLETED");
      if (completed.length > 0) {
        setSelectedApptId(completed[0].id);
      } else if (appts.length > 0) {
        setSelectedApptId(appts[0].id);
      }

      // Prefill settings
      const cl = res.appointments[0]?.clinic;
      if (cl) {
        setClinicName(cl.name);
        setClinicAddress(cl.address || "");
        setClinicPhone(cl.phone || "");
        setClinicLogo(cl.logoUrl || "");
        setClinicColor(cl.primaryColor || "#0f766e");
      }
    } else {
      router.push("/login");
    }
    setLoading(false);
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const handleLogout = async () => {
    await logoutAction();
    router.push("/login");
    router.refresh();
  };

  const handleReminder = async (apptId: string, channel: "SMS" | "EMAIL") => {
    const res = await triggerManualReminder(apptId, channel);
    if (res.success) {
      alert(`Outbound manual ${channel} checklist reminder dispatched to patient!`);
      loadDashboard();
    }
  };

  const handleVerifyInsurance = async (insuranceId: string, status: "VERIFIED" | "REJECTED") => {
    const res = await updateInsuranceStatus(insuranceId, status);
    if (res.success) {
      alert(`Insurance status updated to ${status}. Logged to HIPAA audit ledger.`);
      loadDashboard();
    }
  };

  const handleToggleRule = async (ruleId: string, currentStatus: boolean) => {
    const res = await toggleAutomationRule(ruleId, !currentStatus);
    if (res.success) {
      loadDashboard();
    }
  };

  const handleSaveSettings = async () => {
    const clId = data?.appointments[0]?.clinicId;
    if (!clId) return;

    setSavingSettings(true);
    const res = await updateClinicBranding(clId, {
      name: clinicName,
      address: clinicAddress,
      phone: clinicPhone,
      logoUrl: clinicLogo,
      primaryColor: clinicColor,
    });
    setSavingSettings(false);

    if (res.success) {
      alert("Clinic Branding & White-Label preferences saved successfully!");
      loadDashboard();
    } else {
      alert("Failed to save: " + res.error);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col justify-center items-center">
        <Loader2 className="w-10 h-10 animate-spin text-teal-500 mb-2" />
        <p className="text-xs text-slate-400 font-semibold">Opening secure dashboard OS...</p>
      </div>
    );
  }

  // Filter appointments
  const filteredAppointments = data?.appointments.filter((a: any) => {
    const name = `${a.patient.firstName} ${a.patient.lastName}`.toLowerCase();
    const reason = a.reason.toLowerCase();
    const query = searchQuery.toLowerCase();
    return name.includes(query) || reason.includes(query);
  });

  const selectedAppt = data?.appointments.find((a: any) => a.id === selectedApptId);
  const parsedRiskFlags: string[] = selectedAppt?.riskFlags ? JSON.parse(selectedAppt.riskFlags) : [];
  const parsedRecQuestions: string[] = selectedAppt?.recQuestions ? JSON.parse(selectedAppt.recQuestions) : [];
  const parsedPrepChecklist: string[] = selectedAppt?.prepChecklist ? JSON.parse(selectedAppt.prepChecklist) : [];
  const parsedSummary = selectedAppt?.aiSummary ? JSON.parse(selectedAppt.aiSummary) : null;

  return (
    <div className="h-screen w-screen bg-slate-950 text-slate-100 flex flex-col md:flex-row font-sans overflow-hidden">
      
      {/* MOBILE HEADER */}
      <header className="md:hidden flex items-center justify-between p-4 border-b border-slate-900 bg-slate-950 sticky top-0 z-40 shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white" style={{ backgroundColor: clinicColor }}>
            <Activity className="w-4.5 h-4.5" />
          </div>
          <div>
            <span className="font-bold text-xs tracking-tight text-white block truncate max-w-[150px]">
              {clinicName || "IntakeFlow"}
            </span>
            <span className="text-[8px] uppercase font-bold text-slate-500 tracking-wider block">
              Clinic OS
            </span>
          </div>
        </div>
        <button
          onClick={() => setMobileMenuOpen(true)}
          className="w-9 h-9 border border-slate-900 bg-slate-900 hover:bg-slate-850 rounded-xl flex items-center justify-center text-slate-400 cursor-pointer"
        >
          <Menu className="w-5 h-5" />
        </button>
      </header>

      {/* MOBILE DRAWER */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 md:hidden flex justify-end">
          <div className="w-full max-w-xs bg-slate-950 border-l border-slate-900 p-6 flex flex-col justify-between h-full shadow-2xl animate-in slide-in-from-right duration-200">
            <div className="space-y-6 overflow-y-auto">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white" style={{ backgroundColor: clinicColor }}>
                    <Activity className="w-4.5 h-4.5" />
                  </div>
                  <div>
                    <span className="font-bold text-xs tracking-tight text-white block truncate max-w-[120px]">
                      {clinicName || "IntakeFlow"}
                    </span>
                    <span className="text-[8px] uppercase font-bold text-slate-500 tracking-wider block">
                      Clinic OS
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-8 h-8 border border-slate-900 bg-slate-900 hover:bg-slate-850 rounded-lg flex items-center justify-center text-slate-400 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <nav className="space-y-1 text-xs font-semibold text-slate-400">
                <button
                  onClick={() => {
                    setActiveTab("receptionist");
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition cursor-pointer ${
                    activeTab === "receptionist"
                      ? "bg-slate-900 text-teal-400 border border-slate-800"
                      : "hover:bg-slate-900/50 hover:text-slate-200"
                  }`}
                >
                  <Users className="w-4 h-4" />
                  Receptionist Queue
                </button>
                
                <button
                  onClick={() => {
                    setActiveTab("doctor");
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition cursor-pointer ${
                    activeTab === "doctor"
                      ? "bg-slate-900 text-teal-400 border border-slate-800"
                      : "hover:bg-slate-900/50 hover:text-slate-200"
                  }`}
                >
                  <Sparkles className="w-4 h-4" />
                  Doctor Workspace
                </button>

                <button
                  onClick={() => {
                    setActiveTab("analytics");
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition cursor-pointer ${
                    activeTab === "analytics"
                      ? "bg-slate-900 text-teal-400 border border-slate-800"
                      : "hover:bg-slate-900/50 hover:text-slate-200"
                  }`}
                >
                  <TrendingUp className="w-4 h-4" />
                  Intake Analytics
                </button>

                <button
                  onClick={() => {
                    setActiveTab("automation");
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition cursor-pointer ${
                    activeTab === "automation"
                      ? "bg-slate-900 text-teal-400 border border-slate-800"
                      : "hover:bg-slate-900/50 hover:text-slate-200"
                  }`}
                >
                  <Sliders className="w-4 h-4" />
                  Automation Engine
                </button>

                <button
                  onClick={() => {
                    setActiveTab("settings");
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition cursor-pointer ${
                    activeTab === "settings"
                      ? "bg-slate-900 text-teal-400 border border-slate-800"
                      : "hover:bg-slate-900/50 hover:text-slate-200"
                  }`}
                >
                  <Settings className="w-4 h-4" />
                  Branding & Settings
                </button>

                <button
                  onClick={() => {
                    setActiveTab("audit");
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition cursor-pointer ${
                    activeTab === "audit"
                      ? "bg-slate-900 text-teal-400 border border-slate-800"
                      : "hover:bg-slate-900/50 hover:text-slate-200"
                  }`}
                >
                  <ShieldCheck className="w-4 h-4" />
                  HIPAA Audit Trail
                </button>

                <div className="h-4"></div>
                <div className="text-[10px] uppercase font-bold text-slate-650 px-4 mb-1">Clinic Design</div>
                <Link
                  href="/admin/forms"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-slate-900/50 hover:text-slate-200 transition text-slate-400 font-semibold text-xs"
                >
                  <FileText className="w-4 h-4" />
                  Visual Form Builder
                </Link>
              </nav>
            </div>

            {/* Mobile User Card */}
            <div className="space-y-4 pt-6 border-t border-slate-900">
              <div className="flex items-center gap-3 px-2">
                <div className="w-8 h-8 rounded-full bg-slate-900 border border-slate-850 flex items-center justify-center text-teal-400 font-bold text-xs">
                  {data?.user?.name ? data.user.name.charAt(0) : "U"}
                </div>
                <div className="truncate text-left">
                  <p className="font-semibold text-xs text-slate-350">{data?.user?.name || "Dr. Robert"}</p>
                  <p className="text-[9px] text-slate-500 uppercase tracking-widest">{data?.user?.role || "DOCTOR"}</p>
                </div>
              </div>
              <button
                onClick={() => {
                  handleLogout();
                  setMobileMenuOpen(false);
                }}
                className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-rose-955/20 hover:text-rose-400 border border-transparent rounded-xl text-xs font-semibold text-slate-500 transition cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </button>
            </div>
          </div>
        </div>
      )}
      
      {/* SIDEBAR NAVIGATION */}
      <aside className="w-64 border-r border-slate-900 bg-slate-950 p-6 flex flex-col justify-between hidden md:flex shrink-0">
        <div className="space-y-8">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center text-white" style={{ backgroundColor: clinicColor }}>
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <span className="font-bold text-sm tracking-tight text-white block">
                {clinicName || "IntakeFlow"}
              </span>
              <span className="text-[9px] uppercase font-bold text-slate-500 tracking-wider">
                Clinic Operating System
              </span>
            </div>
          </div>

          <nav className="space-y-1 text-xs font-semibold text-slate-400">
            <button
              onClick={() => setActiveTab("receptionist")}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition cursor-pointer ${
                activeTab === "receptionist"
                  ? "bg-slate-900 text-teal-400 border border-slate-800"
                  : "hover:bg-slate-900/50 hover:text-slate-200"
              }`}
            >
              <Users className="w-4 h-4" />
              Receptionist Queue
            </button>
            
            <button
              onClick={() => setActiveTab("doctor")}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition cursor-pointer ${
                activeTab === "doctor"
                  ? "bg-slate-900 text-teal-400 border border-slate-800"
                  : "hover:bg-slate-900/50 hover:text-slate-200"
              }`}
            >
              <Sparkles className="w-4 h-4" />
              Doctor Workspace
            </button>

            <button
              onClick={() => setActiveTab("analytics")}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition cursor-pointer ${
                activeTab === "analytics"
                  ? "bg-slate-900 text-teal-400 border border-slate-800"
                  : "hover:bg-slate-900/50 hover:text-slate-200"
              }`}
            >
              <TrendingUp className="w-4 h-4" />
              Intake Analytics
            </button>

            <button
              onClick={() => setActiveTab("automation")}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition cursor-pointer ${
                activeTab === "automation"
                  ? "bg-slate-900 text-teal-400 border border-slate-800"
                  : "hover:bg-slate-900/50 hover:text-slate-200"
              }`}
            >
              <Sliders className="w-4 h-4" />
              Automation Engine
            </button>

            <button
              onClick={() => setActiveTab("settings")}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition cursor-pointer ${
                activeTab === "settings"
                  ? "bg-slate-900 text-teal-400 border border-slate-800"
                  : "hover:bg-slate-900/50 hover:text-slate-200"
              }`}
            >
              <Settings className="w-4 h-4" />
              Branding & Settings
            </button>

            <button
              onClick={() => setActiveTab("audit")}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition cursor-pointer ${
                activeTab === "audit"
                  ? "bg-slate-900 text-teal-400 border border-slate-800"
                  : "hover:bg-slate-900/50 hover:text-slate-200"
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              HIPAA Audit Trail
            </button>

            <div className="h-4"></div>
            <div className="text-[10px] uppercase font-bold text-slate-650 px-4 mb-1">Clinic Design</div>
            <Link
              href="/admin/forms"
              className="flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-slate-900/50 hover:text-slate-200 transition text-slate-400 font-semibold text-xs"
            >
              <FileText className="w-4 h-4" />
              Visual Form Builder
            </Link>
          </nav>
        </div>

        {/* User Card */}
        <div className="space-y-4 pt-6 border-t border-slate-900">
          <div className="flex items-center gap-3 px-2">
            <div className="w-8 h-8 rounded-full bg-slate-900 border border-slate-850 flex items-center justify-center text-teal-400 font-bold text-xs">
              {data?.user?.name ? data.user.name.charAt(0) : "U"}
            </div>
            <div className="truncate text-left">
              <p className="font-semibold text-xs text-slate-350">{data?.user?.name || "Dr. Robert"}</p>
              <p className="text-[9px] text-slate-500 uppercase tracking-widest">{data?.user?.role || "DOCTOR"}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-rose-955/20 hover:text-rose-400 border border-transparent rounded-xl text-xs font-semibold text-slate-500 transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* WORKSPACE CONTENT */}
      <main className="flex-1 flex flex-col min-w-0 md:max-h-screen overflow-y-auto p-6 md:p-8 bg-slate-950">
        
        {/* Workspace Header */}
        <header className="flex justify-between items-center mb-8 pb-4 border-b border-slate-900 flex-wrap gap-4">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
              {activeTab === "receptionist" && "Receptionist Queue OS"}
              {activeTab === "doctor" && "Provider Clinical Briefing"}
              {activeTab === "analytics" && "SaaS Intake Analytics Panel"}
              {activeTab === "automation" && "Smart Communication Engine"}
              {activeTab === "settings" && "White-Label SaaS Portal Customizer"}
              {activeTab === "audit" && "HIPAA Audit compliance logs"}
            </h1>
            <p className="text-slate-500 text-xs mt-1">
              Active Tenant: <span className="text-teal-400 font-semibold">{clinicName}</span> ({clinicAddress || "Primary Suite"})
            </p>
          </div>
          <div className="flex items-center gap-4">
            <button onClick={loadDashboard} className="w-9 h-9 border border-slate-900 bg-slate-900 hover:bg-slate-850 rounded-xl flex items-center justify-center text-slate-400 cursor-pointer">
              <RefreshCw className="w-4.5 h-4.5" />
            </button>
            <div className="text-right hidden sm:block">
              <p className="text-xs font-semibold text-slate-350">Practice System Live</p>
              <p className="text-[10px] text-slate-500">HIPAA Protected Database</p>
            </div>
          </div>
        </header>

        {/* TAB 1: RECEPTIONIST QUEUE */}
        {activeTab === "receptionist" && (
          <div className="space-y-8">
            {/* Search & Timeline schedule block */}
            <div className="grid md:grid-cols-12 gap-6 items-center">
              <div className="md:col-span-8 flex gap-3 flex-wrap">
                <div className="relative flex-1 max-w-sm">
                  <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search patient name, concern, status..."
                    className="w-full pl-10 pr-3 py-2 text-xs bg-slate-900 border border-slate-800 rounded-lg outline-none focus:ring-1 focus:ring-teal-500"
                  />
                </div>
              </div>

              {/* Today's Schedule timeline preview */}
              <div className="md:col-span-4 bg-slate-900/60 border border-slate-850 p-3 rounded-2xl flex items-center gap-4 overflow-x-auto text-[10px]">
                <span className="font-bold text-slate-400 uppercase tracking-wider block shrink-0">Today's Schedule:</span>
                <div className="flex gap-2 shrink-0">
                  <span className="px-2 py-1 rounded bg-emerald-950/40 border border-emerald-900/40 text-emerald-400 font-semibold">9:00 John Doe ✓</span>
                  <span className="px-2 py-1 rounded bg-amber-950/40 border border-amber-900/40 text-amber-400 font-semibold animate-pulse">10:30 Sarah Jenkins ⚠️</span>
                  <span className="px-2 py-1 rounded bg-rose-950/40 border border-rose-900/40 text-rose-400 font-semibold">11:00 Mike Pending</span>
                </div>
              </div>
            </div>

            {/* Queue Table */}
            <div className="bg-slate-900 border border-slate-850 rounded-2xl overflow-hidden shadow-sm">
              <div className="p-4 border-b border-slate-850 bg-slate-900/50 flex justify-between items-center">
                <h3 className="font-bold text-xs">Administrative Intake Queue</h3>
                <span className="text-[10px] text-slate-400 font-semibold">Live verification updates</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[800px] text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-850 text-slate-400 font-semibold">
                    <th className="p-4">Patient Name</th>
                    <th className="p-4">Appointment Reason</th>
                    <th className="p-4 text-center">Completeness</th>
                    <th className="p-4">Insurance Card Verification</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-850">
                  {filteredAppointments?.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-8 text-center text-slate-550">
                        No appointments currently scheduled matching query.
                      </td>
                    </tr>
                  ) : (
                    filteredAppointments?.map((appt: any) => {
                      const score = appt.readinessScore;
                      const scoreColor =
                        score >= 80 ? "text-emerald-400 border-emerald-500/20 bg-emerald-950/20" :
                        score >= 40 ? "text-amber-400 border-amber-500/20 bg-amber-950/20" :
                        "text-rose-400 border-rose-500/20 bg-rose-950/20";
                      
                      const missingItems = [];
                      if (!appt.insurance) missingItems.push("Missing insurance information card upload");
                      if (appt.consents.length === 0) missingItems.push("Required care consent signatures unsigned");
                      if (appt.readinessScore < 75) missingItems.push("Forms incomplete");

                      return (
                        <tr key={appt.id} className="hover:bg-slate-905 transition">
                          <td className="p-4">
                            <p className="font-bold text-white">{appt.patient.firstName} {appt.patient.lastName}</p>
                            <p className="text-[9px] text-slate-500">DOB: {appt.patient.dob} | Phone: {appt.patient.phone}</p>
                          </td>
                          <td className="p-4">
                            <p className="font-semibold text-slate-205">{appt.reason}</p>
                            <p className="text-[9px] text-slate-500">
                              Time: {new Date(appt.dateTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </p>
                          </td>
                          <td className="p-4">
                            <div className="flex items-center justify-center">
                              {/* Hover missing detector list */}
                              <div className="relative group cursor-pointer">
                                <div className={`w-9 h-9 rounded-full border-2 flex items-center justify-center font-extrabold text-[10px] ${scoreColor}`}>
                                  {score}%
                                </div>
                                {missingItems.length > 0 && (
                                  <div className="absolute left-1/2 -translate-x-1/2 bottom-full mb-2 bg-slate-900 border border-slate-800 text-[9px] text-rose-400 p-2.5 rounded-lg w-48 hidden group-hover:block z-30 shadow-xl leading-normal space-y-1">
                                    <p className="font-bold text-slate-300 border-b border-slate-800 pb-1 mb-1 uppercase tracking-wider text-[8px]">Missing Items:</p>
                                    {missingItems.map((item, idx) => (
                                      <p key={idx} className="flex items-start gap-1">
                                        <span className="text-rose-500 shrink-0">•</span> {item}
                                      </p>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="p-4">
                            {appt.insurance ? (
                              <div className="space-y-1">
                                <p className="font-semibold text-slate-300">{appt.insurance.provider} (ID: {appt.insurance.memberId})</p>
                                <div className="flex items-center gap-2">
                                  {appt.insurance.status === "VERIFIED" ? (
                                    <span className="px-2 py-0.5 rounded-full font-bold bg-emerald-950 text-emerald-400 border border-emerald-900/40 text-[8px]">Verified ✓</span>
                                  ) : appt.insurance.status === "REJECTED" ? (
                                    <span className="px-2 py-0.5 rounded-full font-bold bg-rose-950 text-rose-400 border border-rose-900/40 text-[8px]">Rejected X</span>
                                  ) : (
                                    <div className="flex items-center gap-1.5">
                                      <span className="px-2 py-0.5 rounded-full font-bold bg-amber-955 text-amber-400 border border-amber-900/40 text-[8px]">Pending</span>
                                      <button
                                        onClick={() => handleVerifyInsurance(appt.insurance.id, "VERIFIED")}
                                        className="text-[9px] font-bold text-emerald-400 hover:underline cursor-pointer"
                                      >
                                        Verify
                                      </button>
                                      <button
                                        onClick={() => handleVerifyInsurance(appt.insurance.id, "REJECTED")}
                                        className="text-[9px] font-bold text-rose-400 hover:underline cursor-pointer"
                                      >
                                        Reject
                                      </button>
                                    </div>
                                  )}
                                  {appt.insurance.cardFrontUrl && (
                                    <a
                                      href={appt.insurance.cardFrontUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="text-[9px] font-bold text-teal-400 hover:underline flex items-center gap-0.5"
                                    >
                                      <ImageIcon className="w-3 h-3" /> Card Front
                                    </a>
                                  )}
                                </div>
                              </div>
                            ) : (
                              <span className="text-[10px] text-slate-500 italic">No insurance loaded.</span>
                            )}
                          </td>
                          <td className="p-4 text-right space-y-1">
                            <div className="flex justify-end gap-1.5 flex-wrap">
                              <button
                                onClick={() => handleReminder(appt.id, "SMS")}
                                className="px-2 py-1 bg-slate-950 hover:bg-slate-900 border border-slate-800 text-[10px] font-bold rounded-lg transition text-slate-400 hover:text-slate-200 cursor-pointer"
                              >
                                Send SMS
                              </button>
                              <button
                                onClick={() => handleReminder(appt.id, "EMAIL")}
                                className="px-2 py-1 bg-slate-950 hover:bg-slate-900 border border-slate-800 text-[10px] font-bold rounded-lg transition text-slate-400 hover:text-slate-200 cursor-pointer"
                              >
                                Email Nudge
                              </button>
                              <button
                                onClick={() => {
                                  setSelectedApptId(appt.id);
                                  setActiveTab("doctor");
                                }}
                                className="px-2.5 py-1 bg-teal-600 hover:bg-teal-700 text-white text-[10px] font-bold rounded-lg transition cursor-pointer"
                              >
                                View Chart
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
          </div>
        )}

        {/* TAB 2: DOCTOR WORKSPACE */}
        {activeTab === "doctor" && (
          <div className="grid md:grid-cols-12 gap-8 items-stretch">
            {/* Left Column - Patient Select Menu */}
            <div className="md:col-span-4 bg-slate-905 border border-slate-900 rounded-3xl p-5 space-y-4 max-h-48 md:max-h-[calc(100vh-12rem)] overflow-y-auto">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Select Patient Chart</h3>
              <div className="space-y-2">
                {data?.appointments.map((appt: any) => {
                  const isSelected = appt.id === selectedApptId;
                  return (
                    <button
                      key={appt.id}
                      onClick={() => setSelectedApptId(appt.id)}
                      className={`w-full text-left p-3.5 rounded-2xl border text-xs cursor-pointer transition ${
                        isSelected
                          ? "border-teal-500 bg-slate-900 text-white"
                          : "border-slate-850 hover:border-slate-800 text-slate-400"
                      }`}
                    >
                      <div className="flex justify-between items-center">
                        <span className="font-bold text-slate-200">{appt.patient.firstName} {appt.patient.lastName}</span>
                        {appt.intakeStatus === "COMPLETED" ? (
                          <span className="text-[8px] px-1.5 py-0.5 rounded-full font-bold bg-emerald-950 text-emerald-400 uppercase border border-emerald-900/40">Ready</span>
                        ) : (
                          <span className="text-[8px] px-1.5 py-0.5 rounded-full font-bold bg-rose-955 text-rose-455 uppercase border border-rose-900/40">Pending</span>
                        )}
                      </div>
                      <p className="text-[9px] text-slate-500 mt-1 truncate">{appt.reason}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right Column - Briefing Details */}
            <div className="md:col-span-8 space-y-6">
              {selectedAppt ? (
                <div className="space-y-6">
                  
                  {/* AI Patient summary brief cards */}
                  <div className="bg-slate-900 border border-slate-850 p-6 rounded-3xl space-y-4 shadow-sm text-left">
                    <div className="flex justify-between items-center pb-2 border-b border-slate-805">
                      <div className="flex items-center gap-2">
                        <Sparkles className="w-5 h-5 text-teal-400" />
                        <div>
                          <h3 className="font-bold text-xs text-white uppercase tracking-wider">AI Patient Intake Summary</h3>
                          <p className="text-[9px] text-slate-500">HIPAA compliant structured analysis</p>
                        </div>
                      </div>
                      <span className="text-[9px] px-2 py-0.5 rounded-full bg-slate-950 text-teal-400 border border-slate-850 font-bold uppercase">
                        Readiness: {selectedAppt.readinessScore}%
                      </span>
                    </div>

                    {parsedSummary ? (
                      <div className="grid sm:grid-cols-2 gap-6 text-xs leading-relaxed text-slate-300">
                        <div>
                          <span className="font-bold text-teal-400 block mb-1">Visit Reason & Concern</span>
                          <p className="bg-slate-950 p-3 rounded-xl border border-slate-850 text-slate-350">{parsedSummary.mainConcern || selectedAppt.reason}</p>
                        </div>
                        <div>
                          <span className="font-bold text-teal-400 block mb-1">Medical Conditions</span>
                          <p className="bg-slate-950 p-3 rounded-xl border border-slate-850 text-slate-355">{parsedSummary.medicalHistory || "None reported."}</p>
                        </div>
                        <div>
                          <span className="font-bold text-teal-400 block mb-1">Drug Allergies</span>
                          <p className="bg-slate-950 p-3 rounded-xl border border-slate-855 text-slate-350">{parsedSummary.allergies || "No known allergies."}</p>
                        </div>
                        <div>
                          <span className="font-bold text-teal-400 block mb-1">Insurance & Documents Summary</span>
                          <p className="bg-slate-950 p-3 rounded-xl border border-slate-850 text-slate-350">
                            {parsedSummary.insuranceInfo || "Self-pay / details incomplete."}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="p-8 text-center text-slate-500 italic">
                        No AI summary generated yet. Complete patient forms to parse results.
                      </div>
                    )}
                  </div>

                  {/* Red Alerts warnings */}
                  {parsedRiskFlags.length > 0 && (
                    <div className="bg-rose-955/20 border border-rose-900/50 p-4.5 rounded-2xl text-xs space-y-2">
                      <span className="font-bold text-rose-400 flex items-center gap-1.5 uppercase tracking-wider text-[10px]">
                        <AlertTriangle className="w-4 h-4 shrink-0" /> High-Risk Clinical Alerts:
                      </span>
                      <div className="space-y-1.5 pl-5 text-rose-300 leading-normal">
                        {parsedRiskFlags.map((flag, idx) => (
                          <p key={idx}>• {flag}</p>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* 3 Recommended questions & Pre-Op checklists */}
                  <div className="grid sm:grid-cols-2 gap-6">
                    {/* Recommended provider questions */}
                    <div className="bg-slate-900 border border-slate-850 p-5 rounded-3xl space-y-4 shadow-sm text-left">
                      <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                        <MessageSquare className="w-4 h-4 text-teal-600" /> Recommended Questions (Pre-Visit)
                      </h4>
                      <ul className="text-xs space-y-2 text-slate-300 leading-normal pl-4 list-decimal">
                        {parsedRecQuestions.map((q, idx) => (
                          <li key={idx} className="hover:text-white transition">{q}</li>
                        ))}
                      </ul>
                    </div>

                    {/* Pre-Op surgical checklist */}
                    <div className="bg-slate-900 border border-slate-850 p-5 rounded-3xl space-y-4 shadow-sm text-left">
                      <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                        <ClipboardCheck className="w-4 h-4 text-teal-600" /> Clinical Preparation Checklist
                      </h4>
                      <div className="space-y-2 text-xs text-slate-300 pl-1">
                        {parsedPrepChecklist.map((item, idx) => (
                          <div key={idx} className="flex items-start gap-2.5">
                            <input type="checkbox" id={`chk-${idx}`} className="w-4 h-4 rounded text-teal-600 border-slate-800 bg-slate-950 focus:ring-teal-500 cursor-pointer mt-0.5" />
                            <label htmlFor={`chk-${idx}`} className="cursor-pointer">{item}</label>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Consents and signed version history logs */}
                  <div className="bg-slate-900 border border-slate-850 p-5 rounded-3xl space-y-4 shadow-sm text-left text-xs">
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                      <FileSignature className="w-4 h-4 text-teal-600" /> Patient Consents & Signatures Audit
                    </h4>
                    {selectedAppt.consents.length === 0 ? (
                      <p className="text-slate-500 italic text-[11px]">No disclosures signed yet.</p>
                    ) : (
                      <div className="space-y-3">
                        {selectedAppt.consents.map((consent: any, idx: number) => (
                          <div key={idx} className="flex justify-between items-center p-3 bg-slate-950 border border-slate-850 rounded-xl">
                            <div>
                              <p className="font-bold text-slate-200">{consent.title}</p>
                              <p className="text-[9px] text-slate-500">Signed: {new Date(consent.signedAt).toLocaleString()} | Version: 2.4</p>
                            </div>
                            {consent.signatureData && (
                              <img src={consent.signatureData} alt="signature" className="h-10 bg-white border border-slate-800 rounded px-2" />
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="h-96 border border-dashed border-slate-850 rounded-3xl flex flex-col justify-center items-center text-slate-500 text-xs">
                  <User className="w-10 h-10 text-slate-800 mb-2" />
                  Select a patient to preview their AI clinical summaries.
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: INTAKE ANALYTICS */}
        {activeTab === "analytics" && (
          <div className="space-y-6 max-w-4xl mx-auto">
            {/* Analytics Widgets grid */}
            <div className="grid sm:grid-cols-3 gap-6">
              <div className="bg-slate-900 border border-slate-850 p-5 rounded-3xl text-left space-y-3">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Intake Completion Rate</span>
                <h3 className="text-4xl font-extrabold text-white">{data?.metrics.completionRate}%</h3>
                <p className="text-[10px] text-slate-400 leading-normal">
                  Out of {data?.metrics.totalAppointments} today's scheduled visits, {data?.metrics.completedIntakes} have completed all onboarding logs.
                </p>
              </div>

              <div className="bg-slate-900 border border-slate-850 p-5 rounded-3xl text-left space-y-3">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Average Onboarding Time</span>
                <h3 className="text-4xl font-extrabold text-teal-400">8.2 min</h3>
                <p className="text-[10px] text-slate-400 leading-normal">
                  Calculated fill times across conversational chat and digital forms steppers.
                </p>
              </div>

              <div className="bg-slate-900 border border-slate-850 p-5 rounded-3xl text-left space-y-3">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Total Missing Documents</span>
                <h3 className="text-4xl font-extrabold text-rose-400">
                  {data?.appointments.filter((a: any) => a.readinessScore < 80).length}
                </h3>
                <p className="text-[10px] text-slate-400 leading-normal">
                  Patients missing insurance cards or electronic care signatures.
                </p>
              </div>
            </div>

            {/* CSAT Survey comments ledger */}
            <div className="bg-slate-900 border border-slate-850 rounded-3xl p-6 text-left space-y-4">
              <div>
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest">CSAT Experience Reviews</h3>
                <p className="text-[10px] text-slate-500 mt-1">Aggregated rating feedback from completed intake surveys.</p>
              </div>

              {/* Aggregates details */}
              <div className="grid grid-cols-3 gap-2 md:gap-4 border-y border-slate-850 py-4 text-center">
                <div>
                  <p className="text-xl font-bold text-white">{data?.metrics.avgRating} / 5.0</p>
                  <p className="text-[9px] text-slate-550">Satisfaction Score</p>
                </div>
                <div>
                  <p className="text-xl font-bold text-white">{data?.metrics.avgEase} / 5.0</p>
                  <p className="text-[9px] text-slate-550">Ease of Onboarding</p>
                </div>
                <div>
                  <p className="text-xl font-bold text-white">{data?.metrics.avgClarity} / 5.0</p>
                  <p className="text-[9px] text-slate-550">Form Question Clarity</p>
                </div>
              </div>

              {/* Comments mock list */}
              <div className="space-y-3.5">
                {[
                  { name: "Sarah Jenkins", rating: 5, comment: "The AI Pre-Visit conversational interview was incredibly easy and fast! Much better than writing out PDF files. Microphone feature worked great." },
                  { name: "John Doe", rating: 4, comment: "Overall very modern experience. OCR took a second to capture my card but parsed it successfully. Appreciated the pre-op check guidelines." }
                ].map((item, idx) => (
                  <div key={idx} className="p-3 bg-slate-950 border border-slate-850 rounded-2xl text-xs space-y-1">
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-slate-300">{item.name}</span>
                      <div className="flex gap-0.5 text-yellow-500">
                        {Array.from({ length: item.rating }).map((_, i) => (
                          <Star key={i} className="w-3 h-3 fill-yellow-500" />
                        ))}
                      </div>
                    </div>
                    <p className="text-[10px] text-slate-450 leading-relaxed italic">"{item.comment}"</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: AUTOMATION ENGINE */}
        {activeTab === "automation" && (
          <div className="space-y-6 max-w-3xl mx-auto text-left">
            <div>
              <h3 className="text-xs font-bold text-slate-450 uppercase tracking-widest">Automation Triggers & Rules</h3>
              <p className="text-[10px] text-slate-500 mt-1">Configure action workflows that send notifications automatically upon clinical events.</p>
            </div>

            <div className="space-y-4">
              {data?.rules.map((rule: any) => (
                <div key={rule.id} className="p-5 bg-slate-900 border border-slate-850 rounded-3xl space-y-3 shadow-xs">
                  <div className="flex justify-between items-center">
                    <div>
                      <span className="px-2 py-0.5 rounded-full font-bold bg-teal-950 text-teal-400 border border-teal-900/40 text-[9px] uppercase tracking-wider">
                        {rule.trigger}
                      </span>
                      <p className="text-xs font-semibold text-white mt-1">Action: {rule.actionType}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-slate-500 font-semibold">{rule.active ? "Active" : "Disabled"}</span>
                      <button
                        onClick={() => handleToggleRule(rule.id, rule.active)}
                        className={`w-10 h-5 rounded-full cursor-pointer transition relative ${
                          rule.active ? "bg-teal-600" : "bg-slate-800"
                        }`}
                      >
                        <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition ${
                          rule.active ? "right-0.5" : "left-0.5"
                        }`}></span>
                      </button>
                    </div>
                  </div>

                  <div className="p-3 bg-slate-950 border border-slate-850 rounded-xl text-[10px] font-mono text-slate-350">
                    <p className="text-slate-500 uppercase tracking-widest text-[8px] font-sans font-bold mb-1">Message Template:</p>
                    {rule.templateText}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 5: WHITE-LABEL SETTINGS */}
        {activeTab === "settings" && (
          <div className="max-w-xl mx-auto bg-slate-900 border border-slate-850 p-6 rounded-3xl text-left space-y-6 shadow-sm">
            <div>
              <h3 className="text-xs font-bold text-slate-450 uppercase tracking-widest flex items-center gap-1.5">
                <Settings className="w-4 h-4 text-teal-600" /> SaaS Customizer Preferences
              </h3>
              <p className="text-[10px] text-slate-500 mt-1">Manage branding variables, custom logos, colors, and domains.</p>
            </div>

            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1">Practice Name</label>
                  <input
                    type="text"
                    value={clinicName}
                    onChange={(e) => setClinicName(e.target.value)}
                    className="w-full text-xs bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-300 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1">Branding Color Accent</label>
                  <div className="flex gap-2 items-center">
                    <input
                      type="color"
                      value={clinicColor}
                      onChange={(e) => setClinicColor(e.target.value)}
                      className="w-8 h-8 rounded border-none bg-transparent cursor-pointer"
                    />
                    <span className="font-mono text-slate-400 text-[10px]">{clinicColor}</span>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-1">Custom Logo Image URL</label>
                <input
                  type="text"
                  value={clinicLogo}
                  onChange={(e) => setClinicLogo(e.target.value)}
                  placeholder="https://myclinic.com/logo.png"
                  className="w-full text-xs bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-300 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1">Office Phone Number</label>
                  <input
                    type="text"
                    value={clinicPhone}
                    onChange={(e) => setClinicPhone(e.target.value)}
                    className="w-full text-xs bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-300 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1">Custom White-Label Domain Bindings</label>
                  <input
                    type="text"
                    disabled
                    value="portal.intakeflowdental.com"
                    className="w-full text-xs bg-slate-950/60 border border-slate-800 rounded-lg px-3 py-2 text-slate-500 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-1">Clinic Address</label>
                <input
                  type="text"
                  value={clinicAddress}
                  onChange={(e) => setClinicAddress(e.target.value)}
                  className="w-full text-xs bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-300 outline-none"
                />
              </div>

              <button
                onClick={handleSaveSettings}
                disabled={savingSettings}
                className="w-full py-2.5 bg-teal-600 hover:bg-teal-700 disabled:bg-teal-600/50 text-white font-bold rounded-xl text-xs transition flex justify-center items-center cursor-pointer shadow-md"
              >
                {savingSettings ? <Loader2 className="w-4 h-4 animate-spin" /> : "Save Branding Settings"}
              </button>
            </div>
          </div>
        )}

        {/* TAB 6: HIPAA AUDIT Logs */}
        {activeTab === "audit" && (
          <div className="space-y-6">
            <div className="text-left">
              <h3 className="text-xs font-bold text-slate-450 uppercase tracking-widest">Cryptographic HIPAA Compliance Trails</h3>
              <p className="text-[10px] text-slate-550 mt-1">Legally binding database read/write ledger audits.</p>
            </div>

            <div className="bg-slate-900 border border-slate-850 rounded-2xl overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[700px] text-left text-xs border-collapse font-mono">
                <thead>
                  <tr className="border-b border-slate-850 text-slate-500 bg-slate-900/50 font-sans font-semibold">
                    <th className="p-4">Timestamp</th>
                    <th className="p-4">Action Event</th>
                    <th className="p-4">User Operator</th>
                    <th className="p-4">Log Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-855 text-[10px] text-slate-400">
                  {data?.logs.map((log: any) => (
                    <tr key={log.id} className="hover:bg-slate-905 transition">
                      <td className="p-4 text-slate-500">{new Date(log.timestamp).toLocaleString()}</td>
                      <td className="p-4 text-teal-400 font-semibold">{log.action}</td>
                      <td className="p-4 text-slate-300">{log.userEmail || "System"}</td>
                      <td className="p-4 text-slate-450 font-sans leading-normal">{log.details}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          </div>
        )}

      </main>
    </div>
  );
}
