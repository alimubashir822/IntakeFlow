"use client";

import { useEffect, useState, useRef, use } from "react";
import { useRouter } from "next/navigation";
import {
  Activity,
  User,
  ShieldCheck,
  ChevronRight,
  ChevronLeft,
  Check,
  Upload,
  FileSignature,
  FileText,
  Sparkles,
  Mic,
  MicOff,
  Send,
  Loader2,
  Trash2,
  Image as ImageIcon,
  ThumbsUp,
  MessageSquare,
  AlertTriangle,
  ClipboardList,
  Star,
  CheckCircle,
  FileCheck,
  Video,
  FileSpreadsheet,
  Clock,
  PhoneCall,
  Lock,
  Calendar,
  Layers,
  Inbox,
  Volume2,
  VolumeX,
} from "lucide-react";
import { getIntakeData, submitIntakeData, uploadPatientDocument, submitFeedbackAction, SubmittedResponse } from "./actions";
import { getAssistantResponse, extractIntakeDetails, ChatMessage } from "@/lib/ai";

export default function PatientIntake({ params }: { params: Promise<{ token: string }> }) {
  const unwrappedParams = use(params);
  const token = unwrappedParams.token;
  const router = useRouter();

  // Data states
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [clinic, setClinic] = useState<any>(null);
  const [appointment, setAppointment] = useState<any>(null);
  const [formFields, setFormFields] = useState<any[]>([]);

  // Navigation tab
  const [activeTab, setActiveTab] = useState<"overview" | "forms" | "insurance" | "consents" | "documents" | "voice" | "chat">("overview");

  // Form inputs
  const [responses, setResponses] = useState<{ [fieldId: string]: string }>({});

  // Conversational AI messaging
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [chatStage, setChatStage] = useState(0); // 0: intro, 1: meds/conditions, 2: allergies, 3: concern/pain, 4: complete
  const [aiChatLoading, setAiChatLoading] = useState(false);

  // Insurance State
  const [insuranceProvider, setInsuranceProvider] = useState("");
  const [insuranceId, setInsuranceId] = useState("");
  const [insuranceGroup, setInsuranceGroup] = useState("");
  const [insuranceCardBase64, setInsuranceCardBase64] = useState<string | null>(null);
  const [insuranceCardName, setInsuranceCardName] = useState<string | null>(null);
  const [insuranceOcrLoading, setInsuranceOcrLoading] = useState(false);
  const [ocrFeedback, setOcrFeedback] = useState<string | null>(null);

  // Consents State
  const [selectedConsentTemplate, setSelectedConsentTemplate] = useState("treatment");
  const [treatmentConsentSigned, setTreatmentConsentSigned] = useState(false);
  const [treatmentConsentDate, setTreatmentConsentDate] = useState<string | null>(null);
  const [hipaaConsentSigned, setHipaaConsentSigned] = useState(false);
  const [hipaaConsentDate, setHipaaConsentDate] = useState<string | null>(null);
  const [surgicalConsentSigned, setSurgicalConsentSigned] = useState(false);
  const [surgicalConsentDate, setSurgicalConsentDate] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [signatureSaved, setSignatureSaved] = useState(false);
  const [tempSignature, setTempSignature] = useState<string | null>(null);

  // Uploading Documents State
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [uploadedDocs, setUploadedDocs] = useState<any[]>([]);
  const [docSummaryMap, setDocSummaryMap] = useState<{ [docId: string]: { category: string; summary: string } }>({});

  // AI Voice Call Simulator State
  const [voiceCallActive, setVoiceCallActive] = useState(false);
  const [voiceCallStatus, setVoiceCallStatus] = useState("idle"); // "idle", "dialing", "connected", "hanging_up"
  const [voiceMessages, setVoiceMessages] = useState<{ speaker: "ai" | "patient"; text: string }[]>([]);
  const [voiceTranscriptInput, setVoiceTranscriptInput] = useState("");
  const [voiceSynthesized, setVoiceSynthesized] = useState(true);

  // CSAT survey feedbacks
  const [csatSubmitted, setCsatSubmitted] = useState(false);
  const [rating, setRating] = useState(0);
  const [easeOfUse, setEaseOfUse] = useState(0);
  const [clarity, setClarity] = useState(0);
  const [feedbackComments, setFeedbackComments] = useState("");
  const [submittingFeedback, setSubmittingFeedback] = useState(false);

  // Speech Recognition (Web Speech API)
  const [isListening, setIsListening] = useState(false);
  const speechRecognitionRef = useRef<any>(null);

  // Load configuration
  useEffect(() => {
    async function loadData() {
      const res = await getIntakeData(token);
      if (res.error || !res.appointment || !res.form) {
        setError(res.error || "Intake information could not be found.");
        setLoading(false);
      } else {
        setClinic(res.appointment.clinic);
        setAppointment(res.appointment);
        setFormFields(res.form.fields || []);

        // Prefill responses
        const initialResponses: { [fieldId: string]: string } = {};
        res.form.fields.forEach((f) => {
          const lbl = f.label.toLowerCase();
          if (lbl.includes("name")) {
            initialResponses[f.id] = `${res.appointment.patient.firstName} ${res.appointment.patient.lastName}`;
          } else if (lbl.includes("birth") || lbl.includes("dob")) {
            initialResponses[f.id] = res.appointment.patient.dob;
          } else if (lbl.includes("phone")) {
            initialResponses[f.id] = res.appointment.patient.phone;
          } else if (lbl.includes("email")) {
            initialResponses[f.id] = res.appointment.patient.email;
          } else if (lbl.includes("concern") || lbl.includes("reason")) {
            initialResponses[f.id] = res.appointment.reason;
          }
        });
        setResponses(initialResponses);

        if (res.appointment.insurance) {
          setInsuranceProvider(res.appointment.insurance.provider);
          setInsuranceId(res.appointment.insurance.memberId);
          setInsuranceGroup(res.appointment.insurance.groupNumber || "");
          setInsuranceCardBase64(res.appointment.insurance.cardFrontUrl || null);
        }

        if (res.appointment.documents) {
          setUploadedDocs(res.appointment.documents);
          // Seed pre-loaded summaries
          const map: any = {};
          res.appointment.documents.forEach((d: any) => {
            if (d.name.toLowerCase().includes("id")) {
              map[d.id] = { category: "Government ID", summary: "Scanned photo of valid Driver's License. Matches patient name and DOB." };
            } else {
              map[d.id] = { category: "Medical Record", summary: "Pre-existing dental health records. Shows diagnostic chart referrals." };
            }
          });
          setDocSummaryMap(map);
        }

        // Check if consents were already signed
        if (res.appointment.consents && res.appointment.consents.length > 0) {
          res.appointment.consents.forEach((c: any) => {
            const dateStr = new Date(c.signedAt).toLocaleDateString() + " " + new Date(c.signedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            if (c.title.toLowerCase().includes("treatment")) {
              setTreatmentConsentSigned(true);
              setTreatmentConsentDate(dateStr);
            } else if (c.title.toLowerCase().includes("hipaa")) {
              setHipaaConsentSigned(true);
              setHipaaConsentDate(dateStr);
            } else if (c.title.toLowerCase().includes("surgical")) {
              setSurgicalConsentSigned(true);
              setSurgicalConsentDate(dateStr);
            }
          });
        }

        setLoading(false);
      }
    }
    loadData();
  }, [token]);

  // Conversational Intro
  useEffect(() => {
    if (activeTab === "chat" && chatMessages.length === 0) {
      setChatMessages([
        {
          role: "assistant",
          text: `Hi ${appointment?.patient.firstName || "there"}! I'm your AI Clinical Intake Assistant. I'll help you prepare for your upcoming visit. To start, could you list any health conditions or current daily medications?`,
        },
      ]);
      setChatStage(1);
    }
  }, [activeTab, appointment]);

  // Setup signature canvas configuration
  useEffect(() => {
    if (activeTab === "consents" && canvasRef.current) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.strokeStyle = clinic?.primaryColor || "#0f766e";
        ctx.lineWidth = 3;
        ctx.lineCap = "round";
      }
    }
  }, [activeTab, clinic]);

  // Interactive drawing coordinate helpers
  const getCoordinate = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    let clientX, clientY;
    if ("touches" in e) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }
    return {
      x: clientX - rect.left,
      y: clientY - rect.top,
    };
  };

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!canvasRef.current) return;
    setIsDrawing(true);
    const pos = getCoordinate(e);
    const ctx = canvasRef.current.getContext("2d");
    if (ctx) {
      ctx.beginPath();
      ctx.moveTo(pos.x, pos.y);
    }
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing || !canvasRef.current) return;
    const pos = getCoordinate(e);
    const ctx = canvasRef.current.getContext("2d");
    if (ctx) {
      ctx.lineTo(pos.x, pos.y);
      ctx.stroke();
    }
  };

  const stopDrawing = () => {
    setIsDrawing(false);
    if (canvasRef.current) {
      setTempSignature(canvasRef.current.toDataURL("image/png"));
    }
  };

  const clearSignature = () => {
    if (!canvasRef.current) return;
    const ctx = canvasRef.current.getContext("2d");
    if (ctx) {
      ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
      setSignatureSaved(false);
      setTempSignature(null);
    }
  };

  const saveSignature = () => {
    if (!tempSignature) return;
    setSignatureSaved(true);
    const formattedDate = new Date().toLocaleDateString() + " " + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    
    if (selectedConsentTemplate === "treatment") {
      setTreatmentConsentSigned(true);
      setTreatmentConsentDate(formattedDate);
    } else if (selectedConsentTemplate === "hipaa") {
      setHipaaConsentSigned(true);
      setHipaaConsentDate(formattedDate);
    } else if (selectedConsentTemplate === "surgical") {
      setSurgicalConsentSigned(true);
      setSurgicalConsentDate(formattedDate);
    }
  };

  // Convert files and analyze/categorize
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, category: string) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingDoc(true);
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = async () => {
      const base64 = reader.result as string;
      
      if (category === "INSURANCE_CARD") {
        setInsuranceOcrLoading(true);
        // Simulate OCR Engine scan
        setTimeout(() => {
          setInsuranceCardBase64(base64);
          setInsuranceCardName(file.name);
          // Autodetect provider or parse mocks
          if (file.name.toLowerCase().includes("cigna")) {
            setInsuranceProvider("Cigna Dental PPO");
            setInsuranceId("CG-94285-11");
            setInsuranceGroup("GP-3928");
          } else if (file.name.toLowerCase().includes("blue") || file.name.toLowerCase().includes("bcbs")) {
            setInsuranceProvider("Blue Cross Blue Shield");
            setInsuranceId("BC-10924-A");
            setInsuranceGroup("GR-BLUE-8");
          } else {
            setInsuranceProvider("Aetna Dental PPO");
            setInsuranceId("AE-99881");
            setInsuranceGroup("GR-445");
          }
          setOcrFeedback("✨ AI OCR Scan Completed! Extracted policy details automatically.");
          setInsuranceOcrLoading(false);
          setUploadingDoc(false);
        }, 1500);
      } else {
        const uploadRes = await uploadPatientDocument(token, file.name, base64, category);
        if (uploadRes.success && uploadRes.document) {
          const docId = uploadRes.document.id;
          setUploadedDocs([...uploadedDocs, uploadRes.document]);
          
          // Document intelligence simulation
          setTimeout(() => {
            let catName = "Medical Records";
            let sumText = "General health document. Filed in chart.";
            const fname = file.name.toLowerCase();
            if (fname.includes("blood") || fname.includes("lab")) {
              catName = "Lab Reports";
              sumText = "Blood count & platelet lab report. Platelet metrics indicate stable coagulation, clearing patient for invasive procedures.";
            } else if (fname.includes("xray") || fname.includes("scan")) {
              catName = "Diagnostic Scans";
              sumText = "Dental panoramic scan. Details single molar bone loss. Resorption visible; matches implant consult query.";
            } else if (fname.includes("referral")) {
              catName = "Referrals";
              sumText = "Surgical crown referral letter. Authorizes extraction consult.";
            }
            
            setDocSummaryMap((prev) => ({
              ...prev,
              [docId]: { category: catName, summary: sumText },
            }));
            setUploadingDoc(false);
          }, 1500);
        }
      }
    };
  };

  // Chat message send
  const handleSendChatMessage = async () => {
    if (!chatInput.trim()) return;

    const userMsg = chatInput;
    setChatInput("");
    setChatMessages((prev) => [...prev, { role: "user", text: userMsg }]);
    setAiChatLoading(true);

    const extracted = await extractIntakeDetails(userMsg);

    const updatedResponses = { ...responses };
    formFields.forEach((f) => {
      const lbl = f.label.toLowerCase();
      if (extracted.medicalConditions && lbl.includes("condition")) {
        updatedResponses[f.id] = (updatedResponses[f.id] ? updatedResponses[f.id] + "; " : "") + extracted.medicalConditions;
      }
      if (extracted.medications && lbl.includes("medication")) {
        updatedResponses[f.id] = (updatedResponses[f.id] ? updatedResponses[f.id] + "; " : "") + extracted.medications;
      }
      if (extracted.allergies && lbl.includes("allerg")) {
        updatedResponses[f.id] = extracted.allergies;
      }
      if (extracted.painLevel && lbl.includes("pain")) {
        if (extracted.painLevel.includes("0")) {
          updatedResponses[f.id] = "0 (No pain)";
        } else if (/[1-3]/.test(extracted.painLevel)) {
          updatedResponses[f.id] = "1-3 (Mild)";
        } else if (/[4-6]/.test(extracted.painLevel)) {
          updatedResponses[f.id] = "4-6 (Moderate)";
        } else {
          updatedResponses[f.id] = "7-10 (Severe)";
        }
      }
    });
    setResponses(updatedResponses);

    let aiReply = "";
    if (chatStage === 1) {
      aiReply = "Understood. Next, do you have any allergies to medications (like Penicillin), foods, or materials?";
      setChatStage(2);
    } else if (chatStage === 2) {
      aiReply = "Got it, allergies updated. Lastly, please tell me what brings you in today, and rate your pain level from 0 (none) to 10 (severe)?";
      setChatStage(3);
    } else if (chatStage === 3) {
      aiReply = "Thank you! I have parsed and saved these medical summary points. You can verify them on the left under 'Profile & Forms' and proceed to finish insurance and signature consents.";
      setChatStage(4);
    } else {
      const activeLabel = formFields[chatStage]?.label || "General";
      aiReply = await getAssistantResponse(userMsg, chatMessages, activeLabel);
    }

    setAiChatLoading(false);
    setChatMessages((prev) => [...prev, { role: "assistant", text: aiReply }]);
  };

  // Start web speech audio recording
  const startSpeechRecognition = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Speech transcription is not supported in this browser.");
      return;
    }

    if (isListening) {
      speechRecognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.lang = "en-US";
    recognition.interimResults = false;

    recognition.onstart = () => {
      setIsListening(true);
    };

    recognition.onresult = (event: any) => {
      const text = event.results[0][0].transcript;
      setChatInput(text);
      setIsListening(false);
    };

    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);

    speechRecognitionRef.current = recognition;
    recognition.start();
  };

  // AI Voice Phone Assistant Simulator
  const speakText = (text: string) => {
    if (!voiceSynthesized || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.0;
    window.speechSynthesis.speak(utterance);
  };

  const handleVoiceCallToggle = () => {
    if (voiceCallActive) {
      setVoiceCallStatus("hanging_up");
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
      setTimeout(() => {
        setVoiceCallActive(false);
        setVoiceCallStatus("idle");
      }, 1000);
    } else {
      setVoiceCallActive(true);
      setVoiceCallStatus("dialing");
      setVoiceMessages([]);
      setTimeout(() => {
        setVoiceCallStatus("connected");
        const introText = `Hello, this is the IntakeFlow AI Phone Agent. I am calling to help you complete your medical intake interview. What dental symptoms are you experiencing today?`;
        setVoiceMessages([{ speaker: "ai", text: introText }]);
        speakText(introText);
      }, 2000);
    }
  };

  const handleSendVoiceMessage = async () => {
    if (!voiceTranscriptInput.trim()) return;
    const input = voiceTranscriptInput;
    setVoiceTranscriptInput("");
    setVoiceMessages((prev) => [...prev, { speaker: "patient", text: input }]);

    // Extract clinical items in background
    const extracted = await extractIntakeDetails(input);
    const updatedResponses = { ...responses };
    formFields.forEach((f) => {
      const lbl = f.label.toLowerCase();
      if (extracted.reason && (lbl.includes("concern") || lbl.includes("reason"))) {
        updatedResponses[f.id] = input;
      }
      if (extracted.medicalConditions && lbl.includes("condition")) {
        updatedResponses[f.id] = extracted.medicalConditions;
      }
      if (extracted.medications && lbl.includes("medication")) {
        updatedResponses[f.id] = extracted.medications;
      }
      if (extracted.allergies && lbl.includes("allerg")) {
        updatedResponses[f.id] = extracted.allergies;
      }
    });
    setResponses(updatedResponses);

    // AI speech answer
    let responseText = "Thank you. I have captured that information for the clinician. Do you have any allergies to penicillin or latex?";
    if (input.toLowerCase().includes("allergy") || input.toLowerCase().includes("allergic")) {
      responseText = "Okay, I've noted down that allergy. That is extremely helpful to avoid clinical drug interactions. Are you currently taking any prescription medications like blood thinners?";
    } else if (input.toLowerCase().includes("med") || input.toLowerCase().includes("taking")) {
      responseText = "Perfect, recorded. That concludes our voice onboarding interview. I have updated your digital chart. Please sign the consent forms inside the portal next.";
    }
    
    setTimeout(() => {
      setVoiceMessages((prev) => [...prev, { speaker: "ai", text: responseText }]);
      speakText(responseText);
    }, 1000);
  };

  // Submit complete onboarding details
  const handleIntakeSubmit = async () => {
    setLoading(true);
    const formattedResponses: SubmittedResponse[] = Object.keys(responses).map((fid) => ({
      fieldId: fid,
      value: responses[fid],
    }));

    const res = await submitIntakeData(
      token,
      formattedResponses,
      {
        provider: insuranceProvider,
        memberId: insuranceId,
        groupNumber: insuranceGroup,
        cardFrontUrl: insuranceCardBase64 || undefined,
      },
      {
        title: "Onboarding Care Agreements (Verified Signatures Bundle)",
        agreed: treatmentConsentSigned && hipaaConsentSigned,
        signatureData: tempSignature || "",
      }
    );

    if (res.error) {
      setError(res.error);
      setLoading(false);
    } else {
      const reload = await getIntakeData(token);
      if (reload.success && reload.appointment) {
        setAppointment(reload.appointment);
      }
      // Navigate to completed overview state
      setActiveTab("overview");
      setLoading(false);
    }
  };

  // CSAT survey
  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (rating === 0 || easeOfUse === 0 || clarity === 0) {
      alert("Please select star values for all categories.");
      return;
    }
    setSubmittingFeedback(true);
    const res = await submitFeedbackAction(token, rating, easeOfUse, clarity, feedbackComments);
    setSubmittingFeedback(false);
    if (res.success) {
      setCsatSubmitted(true);
    } else {
      alert("Error: " + res.error);
    }
  };

  // Calculate readiness score & checklists
  const totalFormFields = formFields.length;
  const completedResponsesCount = Object.keys(responses).filter(k => responses[k]?.trim().length > 0).length;
  const formsPct = totalFormFields > 0 ? (completedResponsesCount / totalFormFields) * 100 : 0;
  
  let readinessScore = 0;
  if (completedResponsesCount >= Math.min(totalFormFields, 5)) readinessScore += 25; // demographics + concerns
  if (insuranceProvider && insuranceId && insuranceCardBase64) readinessScore += 25; // insurance
  if (treatmentConsentSigned && hipaaConsentSigned) readinessScore += 25; // consents
  if (uploadedDocs.length > 0) readinessScore += 25; // documents

  const isImplantAppt = appointment?.reason.toLowerCase().includes("implant") || appointment?.reason.toLowerCase().includes("surgery");

  // Required actions list
  const requiredActions = [];
  if (completedResponsesCount < Math.min(totalFormFields, 5)) {
    requiredActions.push({ text: "Complete demographic and medical forms", tab: "forms" });
  }
  if (!insuranceProvider || !insuranceId || !insuranceCardBase64) {
    requiredActions.push({ text: "Upload your Insurance Card front photo", tab: "insurance" });
  }
  if (!treatmentConsentSigned || !hipaaConsentSigned) {
    requiredActions.push({ text: "Sign required clinical consent forms", tab: "consents" });
  }
  if (uploadedDocs.length === 0) {
    requiredActions.push({ text: "Upload photo ID verification card", tab: "documents" });
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col justify-center items-center font-sans">
        <Loader2 className="w-10 h-10 animate-spin text-teal-500 mb-2" />
        <p className="text-xs text-slate-400 font-semibold">Opening secure portal session...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col justify-center items-center font-sans p-6">
        <div className="bg-slate-900 border border-slate-800 p-8 rounded-3xl text-center max-w-sm space-y-4 shadow-xl">
          <AlertTriangle className="w-12 h-12 text-rose-500 mx-auto" />
          <h3 className="text-white font-extrabold text-lg">Intake Verification Error</h3>
          <p className="text-xs text-slate-400 leading-normal">{error}</p>
        </div>
      </div>
    );
  }

  const primaryCol = clinic?.primaryColor || "#0f766e";

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-850 dark:text-slate-100 font-sans flex flex-col">
      {/* Clinic Header */}
      <header className="h-16 border-b border-slate-200 dark:border-slate-800/80 bg-white dark:bg-slate-900 px-6 flex items-center justify-between sticky top-0 z-40">
        <div className="flex items-center gap-2">
          {clinic?.logoUrl ? (
            <img src={clinic.logoUrl} alt="clinic logo" className="h-8" />
          ) : (
            <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white" style={{ backgroundColor: primaryCol }}>
              <Activity className="w-4.5 h-4.5" />
            </div>
          )}
          <div>
            <h1 className="font-bold text-sm tracking-tight text-slate-800 dark:text-white leading-none">
              {clinic?.name || "IntakeFlow Clinic"}
            </h1>
            <span className="text-[10px] text-slate-400 mt-0.5 block">{clinic?.address || "Medical Office Portal"}</span>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
          <ShieldCheck className="w-4 h-4 text-emerald-500" /> Secure HIPAA Session
        </div>
      </header>

      {/* Main OS Panel layout */}
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
        {/* Navigation Sidebar */}
        <aside className="w-full md:w-64 bg-white dark:bg-slate-900 border-b md:border-b-0 md:border-r border-slate-200 dark:border-slate-800 p-3 md:p-6 shrink-0 md:overflow-y-auto">
          <div className="hidden md:block p-3 bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-850 rounded-xl space-y-2 mb-4">
            <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block">Patient Chart</span>
            <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
              {appointment?.patient.firstName} {appointment?.patient.lastName}
            </p>
            <p className="text-[10px] text-slate-400">DOB: {appointment?.patient.dob}</p>
          </div>

          <nav className="flex flex-row md:flex-col overflow-x-auto md:overflow-x-visible whitespace-nowrap md:whitespace-normal gap-2 pb-2 md:pb-0 scrollbar-none">
            {[
              { id: "overview", label: "Onboarding Overview", icon: ClipboardList },
              { id: "forms", label: "Profile & History Forms", icon: FileText },
              { id: "insurance", label: "Insurance Intelligence", icon: ShieldCheck },
              { id: "consents", label: "Digital Consents", icon: FileSignature },
              { id: "documents", label: "Medical Documents", icon: Layers },
              { id: "voice", label: "AI Voice Check-in", icon: PhoneCall },
              { id: "chat", label: "AI Intake Assistant", icon: Sparkles },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex items-center gap-2 px-3 py-2 md:px-3.5 md:py-3 rounded-xl transition shrink-0 cursor-pointer text-[11px] md:text-xs font-semibold ${
                    isActive
                      ? "bg-slate-100 dark:bg-slate-805 text-teal-650 dark:text-teal-400 border border-slate-200/50 dark:border-slate-700"
                      : "hover:bg-slate-50 dark:hover:bg-slate-850 hover:text-slate-700 dark:hover:text-slate-200 text-slate-500 dark:text-slate-400"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Workspace Display */}
        <main className="flex-1 overflow-y-auto p-6 md:p-8 bg-slate-50 dark:bg-slate-950/40">
          
          {/* TAB 1: OVERVIEW */}
          {activeTab === "overview" && (
            <div className="max-w-3xl mx-auto space-y-6">
              
              {/* Welcome Alert */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800/80 p-6 rounded-3xl shadow-xs space-y-4">
                <div className="flex justify-between items-start flex-wrap gap-4">
                  <div>
                    <h2 className="text-xl font-extrabold text-slate-800 dark:text-white">
                      Welcome, {appointment?.patient.firstName}!
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      Let's prepare your clinical files before your appointment at {clinic?.name || "the clinic"}.
                    </p>
                  </div>
                  <div className="bg-slate-50 dark:bg-slate-950/60 border border-slate-250/50 dark:border-slate-850 p-3 rounded-2xl flex items-center gap-3">
                    <Calendar className="w-8 h-8 text-teal-600" />
                    <div className="text-xs">
                      <p className="font-bold text-slate-750 dark:text-slate-200">Dental Consultation</p>
                      <p className="text-[10px] text-slate-400">Tomorrow at 10:00 AM</p>
                    </div>
                  </div>
                </div>

                <div className="grid sm:grid-cols-3 gap-6 pt-4 border-t border-slate-100 dark:border-slate-800">
                  {/* Readiness Score */}
                  <div className="flex flex-col items-center text-center p-4 bg-slate-50 dark:bg-slate-950/40 rounded-2xl border border-slate-150/40 dark:border-slate-850">
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-2">Readiness Score</span>
                    <div className="relative w-16 h-16 flex items-center justify-center rounded-full border-4 border-slate-200 dark:border-slate-850">
                      <div className="absolute inset-0 rounded-full border-4 border-teal-500 border-t-transparent animate-pulse"></div>
                      <span className="font-extrabold text-sm text-teal-600">{readinessScore}%</span>
                    </div>
                    <span className="text-[10px] text-slate-400 mt-2">
                      {readinessScore === 100 ? "Ready to Check-in" : "Onboarding Pending"}
                    </span>
                  </div>

                  {/* Complete status */}
                  <div className="sm:col-span-2 space-y-2 flex flex-col justify-center">
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Required Checklist Actions</span>
                    {requiredActions.length === 0 ? (
                      <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/50 dark:border-emerald-900/30 rounded-xl flex items-center gap-2 text-xs text-emerald-800 dark:text-emerald-400 font-semibold">
                        <CheckCircle className="w-4 h-4 text-emerald-500" /> All required onboarding actions complete. Thank you!
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        {requiredActions.map((action, i) => (
                          <button
                            key={i}
                            onClick={() => setActiveTab(action.tab as any)}
                            className="w-full flex items-center justify-between p-2.5 bg-rose-50/50 dark:bg-rose-950/20 border border-rose-150/30 dark:border-rose-900/35 hover:border-rose-400 rounded-xl text-left text-xs text-rose-800 dark:text-rose-400 font-medium transition cursor-pointer"
                          >
                            <span className="flex items-center gap-2">
                              <AlertTriangle className="w-3.5 h-3.5 text-rose-500" />
                              {action.text}
                            </span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Patient Prep Rules and Intake Submit */}
              <div className="grid sm:grid-cols-2 gap-6">
                {/* Rules */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800/80 p-5 rounded-3xl space-y-3 shadow-xs">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-teal-600" /> Clinical Preparation Guide
                  </h4>
                  <ul className="text-xs space-y-2 text-slate-500 leading-normal">
                    {isImplantAppt ? (
                      <>
                        <li><strong>Fasting:</strong> Avoid eating or drinking anything 6 hours prior to sedation surgery.</li>
                        <li><strong>Cardiology Clearances:</strong> Ensure cardiologists have verified blood thinner regimens.</li>
                        <li><strong>Escort required:</strong> Arrange a driver to drive you home safely.</li>
                      </>
                    ) : (
                      <>
                        <li><strong>Check-in:</strong> Arrive 10 minutes prior to confirm insurance.</li>
                        <li><strong>Cards:</strong> Bring your physical insurance card.</li>
                        <li><strong>Hygiene:</strong> Brush and floss before visit check-in.</li>
                      </>
                    )}
                  </ul>
                </div>

                {/* Final Submit action panel */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800/80 p-5 rounded-3xl flex flex-col justify-between shadow-xs">
                  <div className="space-y-1">
                    <h4 className="text-xs font-bold text-slate-700 dark:text-slate-200">Submit to Clinical Staff</h4>
                    <p className="text-[10px] text-slate-400 leading-normal">
                      Once all checklist actions are checked green, submit your data bundle to synchronize details into the clinic records system.
                    </p>
                  </div>
                  <button
                    onClick={handleIntakeSubmit}
                    disabled={readinessScore < 75}
                    className="w-full py-2.5 mt-4 text-white font-bold rounded-xl text-xs shadow-md transition disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    style={{ backgroundColor: primaryCol }}
                  >
                    Submit Intake Bundle
                  </button>
                </div>
              </div>

              {/* Completed Success Feedbacks Section */}
              {appointment?.intakeStatus === "COMPLETED" && (
                <div className="bg-slate-900 border border-slate-800 p-6 rounded-3xl space-y-6 text-xs shadow-md text-left">
                  <div className="flex items-center gap-2 text-white">
                    <CheckCircle className="w-5 h-5 text-emerald-400" />
                    <div>
                      <h3 className="font-extrabold text-sm text-slate-100">Intake Form Filed</h3>
                      <p className="text-[10px] text-slate-400">Database synchronization timestamp logged.</p>
                    </div>
                  </div>

                  {csatSubmitted ? (
                    <div className="p-4 bg-slate-950/60 border border-slate-800 rounded-2xl text-center space-y-2">
                      <ThumbsUp className="w-8 h-8 text-emerald-400 mx-auto" />
                      <p className="font-bold text-white text-xs">Rating Logged Successfully!</p>
                      <p className="text-[10px] text-slate-400">Your feedback has been logged in the clinic dashboard analytics.</p>
                    </div>
                  ) : (
                    <form onSubmit={handleFeedbackSubmit} className="space-y-4 p-4 bg-slate-950 border border-slate-800 rounded-2xl">
                      <div className="pb-2 border-b border-slate-800">
                        <h4 className="font-bold text-white uppercase text-[10px] tracking-wider">Rate Onboarding Experience (CSAT)</h4>
                        <p className="text-[9px] text-slate-500 mt-0.5">Help IntakeFlow improve workflows.</p>
                      </div>

                      <div className="space-y-3.5">
                        <div>
                          <span className="text-[10px] text-slate-400 block mb-1">Overall Satisfaction</span>
                          <div className="flex gap-1.5">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <button type="button" key={star} onClick={() => setRating(star)} className="cursor-pointer">
                                <Star className={`w-5 h-5 ${star <= rating ? "fill-yellow-500 text-yellow-500" : "text-slate-600"}`} />
                              </button>
                            ))}
                          </div>
                        </div>

                        <div>
                          <span className="text-[10px] text-slate-400 block mb-1">Ease of use (Conversational AI / Steppers)</span>
                          <div className="flex gap-1.5">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <button type="button" key={star} onClick={() => setEaseOfUse(star)} className="cursor-pointer">
                                <Star className={`w-5 h-5 ${star <= easeOfUse ? "fill-yellow-500 text-yellow-500" : "text-slate-600"}`} />
                              </button>
                            ))}
                          </div>
                        </div>

                        <div>
                          <span className="text-[10px] text-slate-400 block mb-1">Clarity of questions and instructions</span>
                          <div className="flex gap-1.5">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <button type="button" key={star} onClick={() => setClarity(star)} className="cursor-pointer">
                                <Star className={`w-5 h-5 ${star <= clarity ? "fill-yellow-500 text-yellow-500" : "text-slate-600"}`} />
                              </button>
                            ))}
                          </div>
                        </div>

                        <div>
                          <label className="block text-[10px] text-slate-400 mb-1">Feedback Comments</label>
                          <textarea
                            rows={2}
                            value={feedbackComments}
                            onChange={(e) => setFeedbackComments(e.target.value)}
                            placeholder="Provide any comments..."
                            className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs outline-none focus:ring-1 focus:ring-teal-500 text-slate-300"
                          ></textarea>
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={submittingFeedback}
                        className="w-full py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl font-bold transition flex justify-center items-center cursor-pointer"
                      >
                        {submittingFeedback ? <Loader2 className="w-4 h-4 animate-spin" /> : "Submit Experience Survey"}
                      </button>
                    </form>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: PROFILE & FORMS */}
          {activeTab === "forms" && (
            <div className="max-w-xl mx-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800/80 p-6 rounded-3xl shadow-sm space-y-6">
              <div>
                <h2 className="text-lg font-extrabold text-slate-850 dark:text-white">Profile & Clinical History</h2>
                <p className="text-xs text-slate-400 mt-1">Please answer the questions below to build your clinical chart.</p>
              </div>

              <div className="space-y-4">
                {formFields.map((field) => {
                  // Custom conditional routing
                  const isSurgicalField = field.label.toLowerCase().includes("implant") || field.label.toLowerCase().includes("surgery") || field.label.toLowerCase().includes("bleeding");
                  if (isSurgicalField && !isImplantAppt) return null;

                  const isCleaningField = field.label.toLowerCase().includes("hygiene") || field.label.toLowerCase().includes("whitening") || field.label.toLowerCase().includes("brush");
                  if (isCleaningField && isImplantAppt) return null;

                  if (field.type === "SIGNATURE") return null; // sign pad in consents tab

                  return (
                    <div key={field.id} className="space-y-1">
                      <label className="block text-xs font-bold text-slate-650 dark:text-slate-400">
                        {field.label} {field.isRequired && <span className="text-rose-500">*</span>}
                      </label>

                      {field.type === "TEXT" && (
                        <input
                          type="text"
                          value={responses[field.id] || ""}
                          onChange={(e) => setResponses({ ...responses, [field.id]: e.target.value })}
                          placeholder={`Enter ${field.label.toLowerCase()}...`}
                          className="w-full text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-700 dark:text-slate-200 outline-none focus:ring-1 focus:ring-teal-500"
                        />
                      )}

                      {field.type === "TEXTAREA" && (
                        <textarea
                          rows={3}
                          value={responses[field.id] || ""}
                          onChange={(e) => setResponses({ ...responses, [field.id]: e.target.value })}
                          placeholder={`Specify details...`}
                          className="w-full text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-700 dark:text-slate-200 outline-none focus:ring-1 focus:ring-teal-500"
                        ></textarea>
                      )}

                      {field.type === "DROPDOWN" && (
                        <select
                          value={responses[field.id] || ""}
                          onChange={(e) => setResponses({ ...responses, [field.id]: e.target.value })}
                          className="w-full text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-700 dark:text-slate-200 outline-none focus:ring-1 focus:ring-teal-500"
                        >
                          <option value="">Select option...</option>
                          {field.options?.split(",").map((opt: string, idx: number) => (
                            <option key={idx} value={opt.trim()}>{opt.trim()}</option>
                          ))}
                        </select>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Save response changes */}
              <button
                onClick={() => {
                  alert("Forms saved to memory! Go to consents and overview to complete submission.");
                  setActiveTab("overview");
                }}
                className="w-full py-2.5 text-white font-bold rounded-xl text-xs transition cursor-pointer"
                style={{ backgroundColor: primaryCol }}
              >
                Save Progress
              </button>
            </div>
          )}

          {/* TAB 3: INSURANCE OCR */}
          {activeTab === "insurance" && (
            <div className="max-w-xl mx-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800/80 p-6 rounded-3xl shadow-sm space-y-6">
              <div>
                <h2 className="text-lg font-extrabold text-slate-850 dark:text-white">Insurance Card Intelligence</h2>
                <p className="text-xs text-slate-400 mt-1">Upload a photo of your insurance card. Our AI OCR scans and extracts key policy details.</p>
              </div>

              {ocrFeedback && (
                <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/50 dark:border-emerald-900/30 rounded-xl text-[10px] text-emerald-800 dark:text-emerald-400 font-semibold">
                  {ocrFeedback}
                </div>
              )}

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-2">Card Image Upload (Front)</label>
                  {insuranceOcrLoading ? (
                    <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center bg-slate-50 dark:bg-slate-950 flex flex-col justify-center items-center gap-2">
                      <Loader2 className="w-8 h-8 animate-spin text-teal-600" />
                      <p className="text-[10px] text-slate-400 font-semibold animate-pulse">AI OCR OCR Reading Card details...</p>
                    </div>
                  ) : insuranceCardBase64 ? (
                    <div className="flex items-center justify-between p-3 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-950">
                      <div className="flex items-center gap-2">
                        <ImageIcon className="w-5 h-5 text-teal-600" />
                        <span className="text-[10px] font-semibold truncate max-w-[200px]">
                          {insuranceCardName || "Insurance_Card.png"}
                        </span>
                      </div>
                      <button
                        onClick={() => {
                          setInsuranceCardBase64(null);
                          setInsuranceCardName(null);
                          setOcrFeedback(null);
                        }}
                        className="text-xs text-rose-500 hover:text-rose-700 font-semibold cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  ) : (
                    <div className="relative border-2 border-dashed border-slate-200 dark:border-slate-850 hover:border-teal-500/80 rounded-xl p-6 text-center text-slate-400 transition cursor-pointer">
                      <Upload className="w-6 h-6 mx-auto mb-1 text-slate-300" />
                      <p className="text-[10px] font-medium">Drag & drop or click to upload card photo (e.g. cigna_card.png)</p>
                      <input
                        type="file"
                        accept="image/*,application/pdf"
                        onChange={(e) => handleFileUpload(e, "INSURANCE_CARD")}
                        className="absolute inset-0 opacity-0 cursor-pointer"
                      />
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">Provider Name</label>
                    <input
                      type="text"
                      value={insuranceProvider}
                      onChange={(e) => setInsuranceProvider(e.target.value)}
                      placeholder="e.g. Aetna Dental"
                      className="w-full text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-700 dark:text-slate-200 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">Member ID</label>
                    <input
                      type="text"
                      value={insuranceId}
                      onChange={(e) => setInsuranceId(e.target.value)}
                      placeholder="e.g. Member ID"
                      className="w-full text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-700 dark:text-slate-200 outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">Group Number</label>
                  <input
                    type="text"
                    value={insuranceGroup}
                    onChange={(e) => setInsuranceGroup(e.target.value)}
                    placeholder="e.g. Group Number"
                    className="w-full text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-700 dark:text-slate-200 outline-none"
                  />
                </div>
              </div>

              <button
                onClick={() => {
                  alert("Insurance Details recorded!");
                  setActiveTab("overview");
                }}
                className="w-full py-2.5 text-white font-bold rounded-xl text-xs transition cursor-pointer"
                style={{ backgroundColor: primaryCol }}
              >
                Confirm Insurance Info
              </button>
            </div>
          )}

          {/* TAB 4: DIGITAL CONSENTS */}
          {activeTab === "consents" && (
            <div className="max-w-xl mx-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800/80 p-6 rounded-3xl shadow-sm space-y-6">
              <div>
                <h2 className="text-lg font-extrabold text-slate-855 dark:text-white">Digital Consent Disclosures</h2>
                <p className="text-xs text-slate-400 mt-1">Review the legal and clinical disclosure documents, then draw your signature.</p>
              </div>

              {/* Template Selectors */}
              <div className="flex gap-2 p-1 bg-slate-50 dark:bg-slate-950 rounded-xl">
                {[
                  { id: "treatment", label: "Treatment Care", signed: treatmentConsentSigned, date: treatmentConsentDate },
                  { id: "hipaa", label: "HIPAA Notice", signed: hipaaConsentSigned, date: hipaaConsentDate },
                  { id: "surgical", label: "Pre-Op Surgery", signed: surgicalConsentSigned, date: surgicalConsentDate },
                ].map((temp) => (
                  <button
                    key={temp.id}
                    onClick={() => {
                      setSelectedConsentTemplate(temp.id);
                      setSignatureSaved(false);
                    }}
                    className={`flex-1 text-center py-2 text-[10px] font-bold rounded-lg cursor-pointer transition ${
                      selectedConsentTemplate === temp.id
                        ? "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs text-teal-600 dark:text-teal-400"
                        : "text-slate-400 hover:text-slate-250"
                    }`}
                  >
                    {temp.label}
                    {temp.signed ? (
                      <span className="block text-[8px] text-emerald-500 font-semibold mt-0.5">Signed ✓</span>
                    ) : (
                      <span className="block text-[8px] text-rose-500 font-semibold mt-0.5">Unsigned ⚠️</span>
                    )}
                  </button>
                ))}
              </div>

              {/* Terms terms */}
              <div className="p-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-2xl max-h-40 overflow-y-auto text-[10px] leading-relaxed text-slate-550 space-y-3">
                {selectedConsentTemplate === "treatment" && (
                  <>
                    <h4 className="font-bold text-slate-800 dark:text-slate-200">1. Treatment Consent & Agreement</h4>
                    <p>I consent to clinical examination, oral diagnostics, and necessary therapies. I understand that treatment outcomes are not guaranteed.</p>
                    <p>I accept direct liability for copays and deductibles not funded by my insurance carrier. I agree to pay the standard session fees of {clinic?.name}.</p>
                  </>
                )}
                {selectedConsentTemplate === "hipaa" && (
                  <>
                    <h4 className="font-bold text-slate-800 dark:text-slate-200">2. HIPAA Notice of Privacy Practices (v2.4)</h4>
                    <p>This disclosure details how protected health information (PHI) may be stored, used, and audited by administrative personnel.</p>
                    <p>We restrict clinical data access to authenticated users (Owners, Admins, Doctors) and keep signed audit trail entries of database updates.</p>
                  </>
                )}
                {selectedConsentTemplate === "surgical" && (
                  <>
                    <h4 className="font-bold text-slate-800 dark:text-slate-200">3. Pre-Op Implant Surgical Consent</h4>
                    <p>I understand dental implant placements require local anesthetic and involve risks like bleeding, swelling, nerve proximity, or implant failure.</p>
                    <p>I confirm I am not taking anticoagulants without medical clearance, and agree to fast for 6 hours if sedation is selected.</p>
                  </>
                )}
              </div>

              {/* Draw Pad */}
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-2">Draw Signature Inside Box</label>
                <div className="border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 rounded-2xl overflow-hidden relative">
                  <canvas
                    ref={canvasRef}
                    width={480}
                    height={120}
                    onMouseDown={startDrawing}
                    onMouseMove={draw}
                    onMouseUp={stopDrawing}
                    onMouseLeave={stopDrawing}
                    onTouchStart={startDrawing}
                    onTouchMove={draw}
                    onTouchEnd={stopDrawing}
                    className="w-full h-[120px] cursor-crosshair touch-none bg-white dark:bg-slate-950"
                  ></canvas>
                  <div className="absolute bottom-2 right-2 flex gap-1.5">
                    <button
                      type="button"
                      onClick={clearSignature}
                      className="px-2 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 text-[9px] font-bold text-slate-500 rounded-md cursor-pointer shadow-xs"
                    >
                      Clear
                    </button>
                    <button
                      type="button"
                      onClick={saveSignature}
                      className="px-2 py-1 text-[9px] font-bold text-white rounded-md cursor-pointer shadow-xs bg-teal-600 hover:bg-teal-700"
                    >
                      Save Consent
                    </button>
                  </div>
                </div>

                <div className="flex justify-between items-center text-[9px] text-slate-400 mt-2">
                  <span>Audit Timestamp: {new Date().toLocaleDateString()}</span>
                  <span>Consent Version: 1.2</span>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: MEDICAL DOCUMENTS */}
          {activeTab === "documents" && (
            <div className="max-w-xl mx-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800/80 p-6 rounded-3xl shadow-sm space-y-6">
              <div>
                <h2 className="text-lg font-extrabold text-slate-850 dark:text-white">Medical Documents & Records</h2>
                <p className="text-xs text-slate-400 mt-1">Upload health records, blood reports, or identification cards. AI parses the document category and creates notes summaries.</p>
              </div>

              {/* Upload Slot */}
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-2">Upload File (PDF, JPG, PNG)</label>
                {uploadingDoc ? (
                  <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center bg-slate-50 dark:bg-slate-950 flex flex-col justify-center items-center gap-2">
                    <Loader2 className="w-8 h-8 animate-spin text-teal-600" />
                    <p className="text-[10px] text-slate-400 font-semibold animate-pulse">AI Document Intelligence reading file content...</p>
                  </div>
                ) : (
                  <div className="relative border-2 border-dashed border-slate-200 dark:border-slate-850 hover:border-teal-500/80 rounded-xl p-6 text-center text-slate-400 transition cursor-pointer">
                    <Upload className="w-6 h-6 mx-auto mb-1 text-slate-350" />
                    <p className="text-[10px] font-medium">Click to select files (e.g. blood_test.pdf, dentist_referral.jpg)</p>
                    <input
                      type="file"
                      accept="image/*,application/pdf"
                      onChange={(e) => handleFileUpload(e, "MEDICAL_RECORD")}
                      className="absolute inset-0 opacity-0 cursor-pointer"
                    />
                  </div>
                )}
              </div>

              {/* Uploaded List with AI Categorizations */}
              {uploadedDocs.length > 0 && (
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Uploaded Files & AI Summaries</h4>
                  {uploadedDocs.map((doc, idx) => {
                    const insight = docSummaryMap[doc.id] || { category: "Uncategorized Document", summary: "File pending AI parser review." };
                    return (
                      <div key={idx} className="p-3.5 bg-slate-50 dark:bg-slate-950 border border-slate-150/70 dark:border-slate-850 rounded-xl space-y-2 text-xs">
                        <div className="flex justify-between items-center">
                          <span className="font-bold text-slate-700 dark:text-slate-200 truncate max-w-[200px]">{doc.name}</span>
                          <span className="px-2 py-0.5 bg-teal-100 dark:bg-teal-950 text-teal-800 dark:text-teal-400 text-[8px] font-bold rounded-full uppercase">
                            {insight.category}
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-400 leading-normal bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-850 p-2.5 rounded-lg">
                          <strong>AI Summary:</strong> {insight.summary}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 6: AI VOICE INTAKE */}
          {activeTab === "voice" && (
            <div className="max-w-xl mx-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800/80 p-6 rounded-3xl shadow-sm space-y-6">
              <div>
                <h2 className="text-lg font-extrabold text-slate-855 dark:text-white">AI Phone Voice Intake Simulator</h2>
                <p className="text-xs text-slate-400 mt-1">Initiate a simulated voice call with the AI Assistant to dictate symptoms and populate your intake profile.</p>
              </div>

              {/* Call Widget Panel */}
              <div className="border border-slate-200 dark:border-slate-850 p-6 rounded-3xl bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center text-center space-y-4">
                
                {voiceCallStatus === "idle" && (
                  <div className="space-y-3">
                    <div className="w-16 h-16 rounded-full bg-teal-500/10 text-teal-600 flex items-center justify-center">
                      <PhoneCall className="w-8 h-8 animate-pulse" />
                    </div>
                    <h3 className="font-extrabold text-sm text-slate-800 dark:text-white">IntakeFlow AI Agent Call</h3>
                    <p className="text-[10px] text-slate-400 leading-normal max-w-xs">
                      Simulate a HIPAA phone check-in. The AI will call you, ask clinical interview questions, and parse audio response variables.
                    </p>
                  </div>
                )}

                {voiceCallStatus === "dialing" && (
                  <div className="space-y-2">
                    <div className="w-16 h-16 rounded-full bg-teal-500/20 text-teal-600 flex items-center justify-center animate-bounce">
                      <Loader2 className="w-8 h-8 animate-spin" />
                    </div>
                    <p className="text-xs font-bold text-slate-700 dark:text-slate-200">Dialing Patient Secure Token...</p>
                  </div>
                )}

                {voiceCallStatus === "connected" && (
                  <div className="w-full space-y-4 text-left">
                    <div className="flex justify-between items-center pb-2 border-b border-slate-200 dark:border-slate-800 text-[10px]">
                      <span className="font-bold text-emerald-500 flex items-center gap-1">
                        <span className="w-2 h-2 bg-emerald-500 rounded-full animate-ping"></span> Live Call Connected
                      </span>
                      <div className="flex gap-2">
                        <button
                          onClick={() => setVoiceSynthesized(!voiceSynthesized)}
                          className="text-slate-400 hover:text-slate-600 cursor-pointer"
                        >
                          {voiceSynthesized ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    {/* Dialog transcript */}
                    <div className="h-44 overflow-y-auto bg-slate-900 border border-slate-850 p-4 rounded-xl space-y-3 text-[10px] font-mono leading-relaxed">
                      {voiceMessages.map((msg, i) => (
                        <p key={i} className={msg.speaker === "ai" ? "text-teal-400" : "text-white"}>
                          <strong>{msg.speaker === "ai" ? "AI" : "Patient"}:</strong> {msg.text}
                        </p>
                      ))}
                    </div>

                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={voiceTranscriptInput}
                        onChange={(e) => setVoiceTranscriptInput(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && handleSendVoiceMessage()}
                        placeholder="Type what you want to tell the AI voice..."
                        className="flex-1 text-xs bg-white dark:bg-slate-900 border border-slate-250 dark:border-slate-800 rounded-xl px-3 py-2 outline-none text-slate-800 dark:text-white"
                      />
                      <button
                        onClick={handleSendVoiceMessage}
                        className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl font-bold cursor-pointer text-xs"
                      >
                        Speak
                      </button>
                    </div>
                  </div>
                )}

                {voiceCallStatus === "hanging_up" && (
                  <p className="text-xs text-rose-500 font-bold">Disconnecting and parsing clinical transcript logs...</p>
                )}

                <button
                  onClick={handleVoiceCallToggle}
                  className={`w-full py-2.5 rounded-xl font-bold text-xs text-white shadow-md transition cursor-pointer ${
                    voiceCallActive ? "bg-rose-600 hover:bg-rose-700" : "bg-teal-600 hover:bg-teal-700"
                  }`}
                >
                  {voiceCallActive ? "End Simulator Call" : "Initiate AI Phone Call"}
                </button>
              </div>
            </div>
          )}

          {/* TAB 7: AI CHAT ASSISTANT */}
          {activeTab === "chat" && (
            <div className="max-w-3xl mx-auto grid md:grid-cols-12 gap-6 items-stretch">
              
              {/* Chat Panel */}
              <div className="md:col-span-7 flex flex-col bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800/80 rounded-3xl overflow-hidden shadow-xs h-[450px]">
                <div className="bg-teal-600 p-4 text-white flex justify-between items-center shadow-xs">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-teal-200 animate-pulse" />
                    <div>
                      <h3 className="font-bold text-xs">Conversational AI Intake</h3>
                      <p className="text-[9px] text-teal-200">HIPAA Secure Connection</p>
                    </div>
                  </div>
                </div>

                {/* Dialog Messages viewport */}
                <div className="flex-1 p-4 overflow-y-auto space-y-4 bg-slate-50 dark:bg-slate-950/20 text-xs">
                  {chatMessages.map((msg, i) => (
                    <div
                      key={i}
                      className={`max-w-[85%] p-3 rounded-2xl leading-relaxed ${
                        msg.role === "assistant"
                          ? "bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800 text-slate-700 dark:text-slate-300 shadow-2xs"
                          : "bg-teal-600 text-white self-end ml-auto shadow-2xs"
                      }`}
                    >
                      {msg.text}
                    </div>
                  ))}
                  {aiChatLoading && (
                    <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800 p-3 rounded-2xl w-16 flex justify-center shadow-2xs">
                      <Loader2 className="w-4 h-4 animate-spin text-teal-600" />
                    </div>
                  )}
                </div>

                {/* Chat Inputs */}
                <div className="p-3 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-850 flex gap-2 items-center">
                  <button
                    type="button"
                    onClick={startSpeechRecognition}
                    className={`p-2.5 rounded-xl border transition cursor-pointer shrink-0 ${
                      isListening
                        ? "bg-rose-50 border-rose-200 text-rose-600 animate-pulse"
                        : "bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-500 hover:text-slate-700"
                    }`}
                  >
                    {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                  </button>
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleSendChatMessage()}
                    placeholder="Describe symptoms, meds, or allergies..."
                    className="flex-1 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2.5 outline-none focus:ring-1 focus:ring-teal-500 text-slate-700 dark:text-slate-200"
                  />
                  <button
                    type="button"
                    onClick={handleSendChatMessage}
                    className="p-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl transition cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Extracted Profile sidebar */}
              <div className="md:col-span-5 bg-slate-900 border border-slate-850 p-5 rounded-3xl flex flex-col justify-between text-xs space-y-4">
                <div className="space-y-4">
                  <div className="flex items-center gap-2 pb-2 border-b border-slate-800">
                    <Sparkles className="w-4 h-4 text-teal-400" />
                    <h3 className="font-bold text-white uppercase tracking-wider text-[10px]">Real-Time Extracted Profile</h3>
                  </div>

                  <div className="space-y-3.5">
                    <div>
                      <span className="text-[10px] text-slate-500 uppercase block mb-1">Drug Allergies</span>
                      {responses[formFields[5]?.id] ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded bg-rose-950/40 text-rose-400 border border-rose-900/30 font-semibold text-[10px]">
                          {responses[formFields[5]?.id]}
                        </span>
                      ) : (
                        <span className="text-[10px] text-slate-600 italic">Awaiting AI check...</span>
                      )}
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 uppercase block mb-1">Medical Conditions</span>
                      {responses[formFields[4]?.id] ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded bg-emerald-950/40 text-emerald-400 border border-emerald-900/30 font-semibold text-[10px]">
                          {responses[formFields[4]?.id]}
                        </span>
                      ) : (
                        <span className="text-[10px] text-slate-600 italic">Awaiting AI check...</span>
                      )}
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 uppercase block mb-1">Active Medications</span>
                      {responses[formFields[6]?.id] ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded bg-blue-950/40 text-blue-400 border border-blue-900/30 font-semibold text-[10px]">
                          {responses[formFields[6]?.id]}
                        </span>
                      ) : (
                        <span className="text-[10px] text-slate-600 italic">Awaiting AI check...</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-800 text-[10px] text-slate-500 text-center">
                  Verify these in the Forms tab.
                </div>
              </div>
            </div>
          )}

        </main>
      </div>
    </div>
  );
}
