"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Save,
  ChevronLeft,
  FileText,
  Type,
  AlignLeft,
  ChevronDown,
  CheckSquare,
  UploadCloud,
  FileSignature,
  Settings,
  Sparkles,
  CheckCircle,
  Loader2,
  Activity,
  Calendar,
  AlertTriangle,
} from "lucide-react";
import { getFormTemplate, saveFormTemplate, FormFieldInput } from "./actions";

export default function FormBuilder() {
  const router = useRouter();
  const [formName, setFormName] = useState("Standard Patient Dental Intake Form");
  const [formDesc, setFormDesc] = useState("Required for checkups, cleanings, and procedures.");
  const [fields, setFields] = useState<FormFieldInput[]>([]);
  const [selectedFieldIndex, setSelectedFieldIndex] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);

  useEffect(() => {
    async function loadForm() {
      const res = await getFormTemplate();
      if (res.success && res.form) {
        setFormName(res.form.name);
        setFormDesc(res.form.description || "");
        setFields(
          res.form.fields.map((f) => ({
            id: f.id,
            label: f.label,
            type: f.type,
            isRequired: f.isRequired,
            options: f.options || "",
            order: f.order,
          }))
        );
        if (res.form.fields.length > 0) {
          setSelectedFieldIndex(0);
        }
      }
      setLoading(false);
    }
    loadForm();
  }, []);

  const addField = (type: string) => {
    let label = "New Field";
    let options = "";

    switch (type) {
      case "TEXT":
        label = "Demographic Short Text";
        break;
      case "DATE":
        label = "Date of Birth / Booking Date";
        break;
      case "TEXTAREA":
        label = "Detailed Symptoms Description";
        break;
      case "DROPDOWN":
        label = "Select Clinical Treatment Plan";
        options = "Routine Cleaning & Exam,Dental Implant Consult,Emergency Crown Replacement,Deep Root Canal";
        break;
      case "CHECKBOX":
        label = "Patient Care Terms Consent agreement";
        break;
      case "FILE":
        label = "Upload Diagnostic Radiographs / Photo ID";
        break;
      case "SIGNATURE":
        label = "Patient Legal E-Signature";
        break;
      case "MEDICAL_QUESTIONS":
        label = "Medical History & Chronic Conditions Checklist";
        options = "Penicillin Allergy,Anticoagulant Drugs,Type 2 Diabetes,Hypertension History";
        break;
    }

    const newField: FormFieldInput = {
      label,
      type,
      isRequired: false,
      options,
      order: fields.length,
    };

    const updated = [...fields, newField];
    setFields(updated);
    setSelectedFieldIndex(updated.length - 1);
  };

  const deleteField = (index: number) => {
    const updated = fields.filter((_, i) => i !== index);
    const reindexed = updated.map((f, i) => ({ ...f, order: i }));
    setFields(reindexed);
    if (selectedFieldIndex === index) {
      setSelectedFieldIndex(reindexed.length > 0 ? 0 : null);
    } else if (selectedFieldIndex !== null && selectedFieldIndex > index) {
      setSelectedFieldIndex(selectedFieldIndex - 1);
    }
  };

  const moveField = (index: number, direction: "up" | "down") => {
    if (direction === "up" && index === 0) return;
    if (direction === "down" && index === fields.length - 1) return;

    const targetIndex = direction === "up" ? index - 1 : index + 1;
    const updated = [...fields];
    
    const temp = updated[index];
    updated[index] = updated[targetIndex];
    updated[targetIndex] = temp;

    const reindexed = updated.map((f, i) => ({ ...f, order: i }));
    setFields(reindexed);
    setSelectedFieldIndex(targetIndex);
  };

  const updateFieldProperty = (index: number, key: keyof FormFieldInput, value: any) => {
    const updated = [...fields];
    updated[index] = { ...updated[index], [key]: value };
    setFields(updated);
  };

  const handleSave = async () => {
    setSaving(true);
    setSaveStatus(null);
    const res = await saveFormTemplate(formName, formDesc, fields);
    setSaving(false);

    if (res.success) {
      setSaveStatus("success");
      setTimeout(() => setSaveStatus(null), 3000);
    } else {
      setSaveStatus("error");
    }
  };

  const activeField = selectedFieldIndex !== null ? fields[selectedFieldIndex] : null;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col font-sans">
      {/* Header */}
      <header className="h-16 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-6 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.push("/clinic/dashboard")}
            className="flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 dark:border-slate-800 rounded-lg text-xs font-semibold text-slate-650 dark:text-slate-350 hover:bg-slate-50 dark:hover:bg-slate-850 transition cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" /> Exit Builder
          </button>
          <div className="h-4 w-px bg-slate-200 dark:bg-slate-800"></div>
          <div className="flex items-center gap-2 hidden sm:flex">
            <div className="w-8 h-8 rounded-lg bg-teal-600 flex items-center justify-center text-white">
              <Activity className="w-4.5 h-4.5" />
            </div>
            <span className="font-bold text-sm tracking-tight text-slate-800 dark:text-slate-200">
              Form Builder Workspace
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {saveStatus === "success" && (
            <span className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
              <CheckCircle className="w-4 h-4" /> <span className="hidden sm:inline">Layout saved successfully!</span>
            </span>
          )}
          {saveStatus === "error" && (
            <span className="text-xs text-rose-600 dark:text-rose-400 font-semibold">
              Error saving template.
            </span>
          )}
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-1.5 px-4 py-2 bg-teal-650 hover:bg-teal-700 disabled:bg-teal-600/50 text-white rounded-lg text-xs font-bold transition shadow-xs cursor-pointer"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <Save className="w-4 h-4" /> Save Form Schema
              </>
            )}
          </button>
        </div>
      </header>

      {loading ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="flex flex-col items-center gap-2">
            <Loader2 className="w-8 h-8 animate-spin text-teal-600" />
            <p className="text-xs text-slate-400 font-semibold">Loading Custom Schema Canvas...</p>
          </div>
        </div>
      ) : (
        <div className="flex-1 grid md:grid-cols-12 md:overflow-hidden">
          {/* Left panel - Toolbox */}
          <div className="md:col-span-3 border-r border-b md:border-b-0 border-slate-200 dark:border-slate-850 bg-white dark:bg-slate-900 p-6 space-y-6 md:overflow-y-auto md:max-h-[calc(100vh-4rem)]">
            <div>
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">Form Description</h3>
              <div className="space-y-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1">Title</label>
                  <input
                    type="text"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    className="w-full text-xs bg-slate-50 dark:bg-slate-950 border border-slate-250 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-700 dark:text-slate-200"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1">Description</label>
                  <textarea
                    rows={2}
                    value={formDesc}
                    onChange={(e) => setFormDesc(e.target.value)}
                    className="w-full text-xs bg-slate-50 dark:bg-slate-950 border border-slate-250 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-700 dark:text-slate-200"
                  ></textarea>
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">Components Toolbox</h3>
              <div className="grid grid-cols-1 gap-2">
                {[
                  { type: "TEXT", label: "Text Input", icon: Type },
                  { type: "DATE", label: "Date Picker", icon: Calendar },
                  { type: "TEXTAREA", label: "Paragraph Response", icon: AlignLeft },
                  { type: "DROPDOWN", label: "Dropdown Selector", icon: ChevronDown },
                  { type: "CHECKBOX", label: "Terms Agreement Checkbox", icon: CheckSquare },
                  { type: "FILE", label: "File Uploader Slot", icon: UploadCloud },
                  { type: "SIGNATURE", label: "E-Signature Pad", icon: FileSignature },
                  { type: "MEDICAL_QUESTIONS", label: "Medical History Block", icon: Sparkles },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.type}
                      onClick={() => addField(item.type)}
                      className="flex items-center gap-3 w-full p-2.5 border border-slate-200 dark:border-slate-800/80 hover:border-teal-500 hover:bg-slate-50 dark:hover:bg-slate-950 rounded-xl text-left text-xs font-semibold text-slate-700 dark:text-slate-350 transition cursor-pointer"
                    >
                      <div className="w-8 h-8 rounded-lg bg-teal-50 dark:bg-teal-950/60 flex items-center justify-center text-teal-650 dark:text-teal-400 shrink-0">
                        <Icon className="w-4 h-4" />
                      </div>
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Center - Visual Canvas */}
          <div className="md:col-span-6 bg-slate-50 dark:bg-slate-955/60 p-6 md:p-8 md:overflow-y-auto md:max-h-[calc(100vh-4rem)] border-b md:border-b-0 md:border-r border-slate-200 dark:border-slate-850">
            <div className="max-w-xl mx-auto space-y-6">
              <div className="text-center pb-6 border-b border-slate-200 dark:border-slate-800/80">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">{formName || "Untitled Form"}</h2>
                <p className="text-xs text-slate-500 mt-1">{formDesc || "No description."}</p>
              </div>

              {fields.length === 0 ? (
                <div className="border-2 border-dashed border-slate-200 dark:border-slate-800/80 rounded-2xl p-12 text-center text-slate-400">
                  <FileText className="w-10 h-10 mx-auto text-slate-300 mb-2" />
                  <p className="text-xs font-semibold">Visual Layout Canvas Empty</p>
                  <p className="text-[10px] mt-1">Add input components from the toolbox to build your clinic intake sheets.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {fields.map((field, index) => {
                    const isSelected = selectedFieldIndex === index;
                    return (
                      <div
                        key={index}
                        onClick={() => setSelectedFieldIndex(index)}
                        className={`p-4 bg-white dark:bg-slate-900 border rounded-2xl shadow-xs transition relative group cursor-pointer ${
                          isSelected
                            ? "border-teal-500 ring-2 ring-teal-500/10 dark:ring-teal-400/10"
                            : "border-slate-200 dark:border-slate-800/80 hover:border-slate-300 dark:hover:border-slate-700"
                        }`}
                      >
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-[9px] font-bold px-2 py-0.5 rounded-full uppercase bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-400">
                            {field.type}
                          </span>
                          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                moveField(index, "up");
                              }}
                              disabled={index === 0}
                              className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-650 rounded-md disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                moveField(index, "down");
                              }}
                              disabled={index === fields.length - 1}
                              className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-655 rounded-md disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                deleteField(index);
                              }}
                              className="p-1 hover:bg-rose-50 dark:hover:bg-rose-955/20 text-slate-400 hover:text-rose-500 rounded-md cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Visual field mock preview */}
                        <div className="space-y-1">
                          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                            {field.label || "Question Title"}
                            {field.isRequired && <span className="text-rose-500 ml-0.5">*</span>}
                          </label>

                          {field.type === "TEXT" && (
                            <input
                              type="text"
                              disabled
                              className="w-full text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-400"
                              placeholder="Demographic short text answer..."
                            />
                          )}

                          {field.type === "DATE" && (
                            <input
                              type="date"
                              disabled
                              className="w-full text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-500"
                            />
                          )}

                          {field.type === "TEXTAREA" && (
                            <textarea
                              disabled
                              rows={2}
                              className="w-full text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-450"
                              placeholder="Clinical summary details response..."
                            ></textarea>
                          )}

                          {field.type === "DROPDOWN" && (
                            <div className="relative">
                              <select
                                disabled
                                className="w-full text-xs bg-slate-50 dark:bg-slate-955 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 pr-8 appearance-none text-slate-500"
                              >
                                <option>Select clinic option...</option>
                                {field.options?.split(",").map((opt, oIdx) => (
                                  <option key={oIdx}>{opt.trim()}</option>
                                ))}
                              </select>
                              <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-2.5" />
                            </div>
                          )}

                          {field.type === "CHECKBOX" && (
                            <div className="flex items-center gap-2 mt-1">
                              <div className="w-4 h-4 border border-slate-300 dark:border-slate-800 rounded bg-slate-50 dark:bg-slate-950"></div>
                              <span className="text-slate-450 text-xs">Agreement checking terms toggle</span>
                            </div>
                          )}

                          {field.type === "FILE" && (
                            <div className="border border-dashed border-slate-200 dark:border-slate-800 rounded-lg p-3 bg-slate-50 dark:bg-slate-950 text-center text-slate-400">
                              <UploadCloud className="w-5 h-5 mx-auto text-slate-350 mb-1" />
                              <p className="text-[10px]">Verify insurance or medical uploads (PDF, JPG)</p>
                            </div>
                          )}

                          {field.type === "SIGNATURE" && (
                            <div className="border border-slate-200 dark:border-slate-800 rounded-lg h-12 bg-slate-50 dark:bg-slate-950 flex items-center justify-center text-slate-400">
                              <FileSignature className="w-4.5 h-4.5 text-slate-350 mr-1.5" />
                              <span className="text-[9px] font-semibold">HIPAA Electronic Signature Canvas</span>
                            </div>
                          )}

                          {field.type === "MEDICAL_QUESTIONS" && (
                            <div className="p-3 bg-teal-50/20 dark:bg-teal-950/20 border border-teal-900/30 rounded-xl space-y-2">
                              <span className="text-[10px] font-bold text-teal-650 dark:text-teal-400 flex items-center gap-1">
                                <Sparkles className="w-3.5 h-3.5" /> AI Medical History Analyzer Block:
                              </span>
                              <div className="flex gap-2 flex-wrap text-[9px] font-semibold">
                                {field.options?.split(",").map((opt, oIdx) => (
                                  <span key={oIdx} className="px-2 py-0.5 bg-slate-200 dark:bg-slate-900 rounded-md border border-slate-300 dark:border-slate-800 text-slate-600 dark:text-slate-300">
                                    {opt.trim()}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right sidebar - Properties Editor */}
          <div className="md:col-span-3 bg-white dark:bg-slate-900 p-6 space-y-6 md:overflow-y-auto md:max-h-[calc(100vh-4rem)]">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
              <Settings className="w-4 h-4 text-teal-600" /> Component Properties
            </h3>

            {activeField ? (
              <div className="space-y-4 text-xs">
                <div>
                  <span className="font-bold text-slate-400 text-[10px] uppercase">Field Type</span>
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-200 mt-0.5">{activeField.type}</p>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1">Field Label / Clinical Question</label>
                  <input
                    type="text"
                    value={activeField.label}
                    onChange={(e) => updateFieldProperty(selectedFieldIndex!, "label", e.target.value)}
                    className="w-full text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-700 dark:text-slate-200 outline-none"
                  />
                </div>

                <div className="flex items-center gap-2 pt-2 pb-1">
                  <input
                    id="isRequired"
                    type="checkbox"
                    checked={activeField.isRequired}
                    onChange={(e) => updateFieldProperty(selectedFieldIndex!, "isRequired", e.target.checked)}
                    className="w-4 h-4 text-teal-600 border-slate-300 rounded cursor-pointer"
                  />
                  <label htmlFor="isRequired" className="font-semibold text-slate-700 dark:text-slate-350 cursor-pointer">
                    Required Field
                  </label>
                </div>

                {(activeField.type === "DROPDOWN" || activeField.type === "MEDICAL_QUESTIONS") && (
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-1">
                      Options (comma-separated list)
                    </label>
                    <textarea
                      rows={4}
                      value={activeField.options}
                      onChange={(e) => updateFieldProperty(selectedFieldIndex!, "options", e.target.value)}
                      placeholder="e.g. Yes,No,Unsure"
                      className="w-full text-xs bg-slate-50 dark:bg-slate-955 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-700 dark:text-slate-200 font-mono"
                    ></textarea>
                  </div>
                )}

                <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex gap-2">
                  <button
                    onClick={() => deleteField(selectedFieldIndex!)}
                    className="flex-1 flex items-center justify-center gap-1 py-2 border border-rose-200 dark:border-rose-955/20 hover:bg-rose-50 dark:hover:bg-rose-950/20 text-rose-600 rounded-xl font-bold cursor-pointer transition text-xs"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Remove Component
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-center p-8 border border-dashed border-slate-250 dark:border-slate-800 rounded-2xl text-slate-400 text-[10px]">
                Select any field component on the canvas visual view to customize properties.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
