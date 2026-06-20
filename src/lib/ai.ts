// AI Helper Utility for IntakeFlow AI
// Handles conversational assistant chat, clinical summary generation, 
// entity extraction, and clinical risk rules scoring.

export interface ChatMessage {
  role: "user" | "assistant";
  text: string;
}

export interface SummaryInput {
  patientName: string;
  dob: string;
  reason: string;
  medicalConditions?: string;
  allergies?: string;
  medications?: string;
  lastDentalVisit?: string;
  painLevel?: string;
  insuranceProvider?: string;
  insuranceId?: string;
  insuranceStatus?: string;
  documentCount: number;
  consentSigned?: boolean;
}

export interface AdvancedClinicalInsight {
  readinessScore: number;
  riskFlags: string[];
  recQuestions: string[];
  prepChecklist: string[];
}

/**
 * Analyzes patient response text and extracts clinical entities in real time.
 * Used during Conversational Pre-Visit Interviews.
 */
export async function extractIntakeDetails(message: string): Promise<Partial<SummaryInput>> {
  const query = message.toLowerCase();
  const result: Partial<SummaryInput> = {};

  // 1. Extract Allergies
  if (query.includes("allergy") || query.includes("allergic") || query.includes("react to")) {
    if (query.includes("penicillin") || query.includes("amoxicillin")) {
      result.allergies = "Penicillin";
    } else if (query.includes("sulfa")) {
      result.allergies = "Sulfa drugs";
    } else if (query.includes("latex")) {
      result.allergies = "Latex";
    } else if (query.includes("aspirin")) {
      result.allergies = "Aspirin";
    } else if (query.includes("codeine")) {
      result.allergies = "Codeine";
    } else if (query.includes("no") || query.includes("none") || query.includes("nothing")) {
      result.allergies = "None";
    }
  }

  // 2. Extract Medications
  if (
    query.includes("take") ||
    query.includes("medication") ||
    query.includes("meds") ||
    query.includes("pill") ||
    query.includes("prescribed") ||
    query.includes("aspirin") ||
    query.includes("metformin") ||
    query.includes("warfarin")
  ) {
    const meds: string[] = [];
    if (query.includes("metformin")) meds.push("Metformin");
    if (query.includes("aspirin")) meds.push("Aspirin");
    if (query.includes("warfarin") || query.includes("coumadin")) meds.push("Warfarin");
    if (query.includes("eliquis")) meds.push("Eliquis");
    if (query.includes("lisinopril") || query.includes("blood pressure meds")) meds.push("Lisinopril");
    if (query.includes("insulin")) meds.push("Insulin");
    
    if (meds.length > 0) {
      result.medications = meds.join(", ");
    }
  }

  // 3. Extract Medical Conditions
  if (
    query.includes("have") ||
    query.includes("diagnosed") ||
    query.includes("history") ||
    query.includes("condition") ||
    query.includes("diabetes") ||
    query.includes("hypertension")
  ) {
    const conds: string[] = [];
    if (query.includes("diabetes") || query.includes("diabetic")) conds.push("Type 2 Diabetes");
    if (query.includes("hypertension") || query.includes("blood pressure")) conds.push("Hypertension");
    if (query.includes("heart")) conds.push("Heart disease");
    if (query.includes("asthma")) conds.push("Asthma");
    
    if (conds.length > 0) {
      result.medicalConditions = conds.join(", ");
    }
  }

  // 4. Extract Pain Level & Concern
  if (query.includes("pain") || query.includes("hurt") || query.includes("ache")) {
    const match = query.match(/\b([0-9]|10)\b/);
    if (match) {
      result.painLevel = `${match[1]} (0-10)`;
    }
    if (query.includes("tooth") || query.includes("molar") || query.includes("gum")) {
      result.reason = message;
    }
  }

  // Gemini API Hook if credentials are provided
  const apiKey = process.env.GEMINI_API_KEY;
  if (apiKey) {
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text: `You are an AI Clinical Entity Extractor. Extract patient intake fields from this user chat message: "${message}".
                    Provide a raw JSON response. Do not include markdown wraps. Fields to extract (if present, otherwise leave blank):
                    "reason" (symptoms/concern), "medicalConditions", "allergies", "medications", "painLevel" (0-10), "patientName", "dob".`,
                  },
                ],
              },
            ],
          }),
        }
      );
      const data = await response.json();
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (text) {
        const cleanText = text.replace(/```json|```/g, "").trim();
        const parsed = JSON.parse(cleanText);
        Object.keys(parsed).forEach((k) => {
          if (parsed[k]) {
            (result as any)[k] = parsed[k];
          }
        });
      }
    } catch (e) {
      console.error("Gemini entity extraction failed, using regex extractor:", e);
    }
  }

  return result;
}

/**
 * Calculates readiness and performs clinical risk/checklist analysis.
 */
export function analyzeClinicalInsights(input: SummaryInput): AdvancedClinicalInsight {
  const riskFlags: string[] = [];
  const recQuestions: string[] = [];
  const prepChecklist: string[] = [];

  // 1. Calculate Readiness Score
  // Weights: Name/DOB (20%), Medical Conditions/Medications (20%), Allergies (20%), Insurance Upload (20%), Consent Signed (20%)
  let score = 0;
  if (input.patientName && input.dob) score += 20;
  if (input.medicalConditions || input.medications) score += 20;
  if (input.allergies) score += 20;
  if (input.insuranceProvider && input.documentCount > 0) score += 20;
  if (input.consentSigned) score += 20;

  // 2. Scan for Clinical Risks (Drug interactions, medical history alerts)
  const allergies = (input.allergies || "").toLowerCase();
  const meds = (input.medications || "").toLowerCase();
  const conditions = (input.medicalConditions || "").toLowerCase();

  // Blood Thinners alert rules
  if (
    meds.includes("aspirin") ||
    meds.includes("warfarin") ||
    meds.includes("heparin") ||
    meds.includes("coumadin") ||
    meds.includes("eliquis") ||
    meds.includes("plavix") ||
    conditions.includes("blood thinner")
  ) {
    riskFlags.push("Blood Thinner Medication: Increased bleeding risk during invasive dental surgery.");
    recQuestions.push("Confirm when the patient last took their blood thinner medication and if dosage is consistent.");
    recQuestions.push("Verify if their prescribing cardiologist has cleared them for surgical treatment.");
    prepChecklist.push("Confirm cardiorespiratory safety and secure stable coagulation metrics before procedure.");
  }

  // Penicillin Allergy alert rules
  if (allergies.includes("penicillin") || allergies.includes("amoxicillin") || allergies.includes("ampicillin")) {
    riskFlags.push("Penicillin Allergy: High anaphylactic/allergic reaction risk. Avoid Beta-lactams.");
    recQuestions.push("Confirm the exact symptoms during Penicillin exposure (e.g. hives, swelling, difficulty breathing).");
    prepChecklist.push("Flag Penicillin Allergy warnings prominently on physical and digital charts.");
    prepChecklist.push("Verify inventory stock of non-beta-lactam alternative antibiotics (e.g. Clindamycin, Azithromycin).");
  }

  // Diabetes alert rules
  if (conditions.includes("diabetes") || conditions.includes("diabetic") || meds.includes("metformin") || meds.includes("insulin")) {
    riskFlags.push("Diabetic Patient: Potential delayed wound healing timeline and blood sugar fluctuation risk.");
    recQuestions.push("Confirm the patient's latest HbA1c reading and if they took their Metformin/insulin and ate breakfast today.");
    prepChecklist.push("Ensure quick-acting glucose paste or juice is available in the operatory workspace.");
    prepChecklist.push("Consult doctor on Metformin patient pre-op blood sugar instructions.");
  }

  // Hypertension rules
  if (conditions.includes("hypertension") || conditions.includes("high blood pressure") || meds.includes("lisinopril")) {
    riskFlags.push("Hypertensive Patient: Risk of blood pressure spikes during epinephrine administration.");
    recQuestions.push("Conduct double blood pressure reading before administering epinephrine-containing local anesthetics.");
    prepChecklist.push("Select alternative non-epinephrine anesthetic solution (e.g. Mepivacaine) if blood pressure checks fail.");
  }

  // General Defaults if empty
  if (riskFlags.length === 0) {
    riskFlags.push("No immediate clinical warnings identified.");
  }
  if (recQuestions.length === 0) {
    recQuestions.push("Review routine medical history parameters with patient.");
    recQuestions.push("Verify reason for visit dental pain scale values.");
  }
  if (prepChecklist.length === 0) {
    prepChecklist.push("Ensure patient demographic files are synchronized in PMS.");
    prepChecklist.push("Conduct routine pre-appointment visual models prep.");
  }

  return {
    readinessScore: score,
    riskFlags,
    recQuestions,
    prepChecklist,
  };
}

/**
 * Generates a clinical summary from patient intake responses.
 * Attempts to use external LLMs if API keys are set, otherwise uses a smart rules engine.
 */
export async function generatePatientSummary(input: SummaryInput): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY;

  if (apiKey) {
    try {
      if (process.env.GEMINI_API_KEY) {
        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [
                {
                  parts: [
                    {
                      text: `You are an AI Clinical Assistant. Generate a structured patient summary for the doctor.
                      Patient Details:
                      - Name: ${input.patientName} (DOB: ${input.dob})
                      - Visit Reason: ${input.reason}
                      - Medical Conditions: ${input.medicalConditions || "None reported"}
                      - Allergies: ${input.allergies || "None reported"}
                      - Medications: ${input.medications || "None reported"}
                      - Last Dental Visit: ${input.lastDentalVisit || "Unknown"}
                      - Pain Level: ${input.painLevel || "N/A"}
                      - Insurance: ${input.insuranceProvider || "N/A"} (${input.insuranceStatus || "Not verified"})
                      - Uploaded Documents: ${input.documentCount} uploaded
                      
                      Provide a clean, doctor-friendly bulleted summary in JSON format with fields:
                      "mainConcern", "medicalHistory", "allergies", "insuranceInfo", "importantNotes".
                      Be concise. Keep clinical terms accurate.`,
                    },
                  ],
                },
              ],
            }),
          }
        );
        const data = await response.json();
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) {
          try {
            const cleanText = text.replace(/```json|```/g, "").trim();
            JSON.parse(cleanText); // Validate JSON
            return cleanText;
          } catch {
            // fallback
          }
        }
      }
    } catch (e) {
      console.error("External AI call failed, falling back to simulator:", e);
    }
  }

  // Fallback simulator output
  const allergiesSummary = input.allergies ? input.allergies : "No known drug or food allergies reported.";
  const medicalHistoryParts = [];
  if (input.medicalConditions && input.medicalConditions.toLowerCase() !== "none") {
    medicalHistoryParts.push(input.medicalConditions);
  }
  if (input.medications && input.medications.toLowerCase() !== "none") {
    medicalHistoryParts.push(`Medications: ${input.medications}`);
  }
  const medicalHistorySummary = medicalHistoryParts.length > 0 
    ? medicalHistoryParts.join("; ") 
    : "No significant pre-existing medical conditions reported.";

  const insuranceInfo = input.insuranceProvider 
    ? `${input.insuranceProvider} (ID: ${input.insuranceId || "Pending"}), Status: ${input.insuranceStatus || "Pending Verification"}`
    : "No insurance card uploaded. Self-pay patient.";

  const summaryObj = {
    mainConcern: `Consultation requested for: ${input.reason}`,
    medicalHistory: medicalHistorySummary,
    allergies: allergiesSummary,
    insuranceInfo: insuranceInfo,
    importantNotes: `Pain level: ${input.painLevel || "N/A"}. Last visit: ${input.lastDentalVisit || "Unknown"}. ${input.documentCount} file(s) filed in chart.`,
  };

  return JSON.stringify(summaryObj);
}

/**
 * Handles conversational queries from the floating Patient Assistant widget during form completion.
 */
export async function getAssistantResponse(
  message: string,
  history: ChatMessage[],
  currentField: string
): Promise<string> {
  const query = message.toLowerCase();

  if (query.includes("why") || query.includes("explain") || query.includes("reason")) {
    if (query.includes("allerg") || currentField.toLowerCase().includes("allerg")) {
      return "Knowing your allergies is critical. It helps us avoid administering medications (like Penicillin) or using dental materials (like latex) that could trigger a dangerous allergic reaction.";
    }
    if (query.includes("medication") || query.includes("drug") || currentField.toLowerCase().includes("medication")) {
      return "Some common medications (e.g., blood thinners, osteoporosis drugs) can affect bleeding, anesthesia, or bone healing during dental work. Knowing your current medications helps the doctor plan your treatment safely.";
    }
    if (query.includes("insurance") || currentField.toLowerCase().includes("insurance")) {
      return "We collect insurance information upfront to pre-verify your benefits. This helps us estimate your out-of-pocket costs and file claims on your behalf before you arrive.";
    }
    if (query.includes("signature") || query.includes("sign") || currentField.toLowerCase().includes("sign")) {
      return "Your signature serves as consent for treatment, verification of the information provided, and acknowledgement of HIPAA privacy practices.";
    }
    return "We collect this information to make sure the clinic has your records complete, verify your identity for billing, and allow our practitioners to review your medical profile before your visit.";
  }

  if (query.includes("allergy") || query.includes("allergic")) {
    if (query.includes("penicillin") || query.includes("amoxicillin")) {
      return "I have noted a Penicillin allergy. I'll make sure it's prominently flagged on your medical summary for the doctor. Are you allergic to any other antibiotics or latex?";
    }
    return "Thank you for letting me know. I've flagged that allergy. Please make sure to write it in the allergies field of the form. Do you have any other allergies?";
  }

  if (query.includes("pain") || query.includes("hurt")) {
    return "I'm sorry to hear that you are in pain. In the 'Pain Level' field, please select the category that best describes what you are experiencing. If you are experiencing a dental emergency (severe swelling, fever, or bleeding), please call the clinic directly at (555) 019-2834.";
  }

  if (query.includes("insurance") || query.includes("card")) {
    return "You can upload a photo or PDF of your insurance card in the Insurance step. If you don't have it on hand, you can skip the upload and fill in the details manually, but uploading the card helps us verify benefits faster.";
  }

  if (query.includes("hello") || query.includes("hi ") || query.includes("hey")) {
    return "Hello! I am your Intake Assistant. I can help explain why we ask certain questions, guide you through the intake form, or help note down symptoms. What can I help you with?";
  }

  return "I've noted that down. If you need any assistance filling out the form, feel free to ask me questions (e.g. 'Why do you ask for medications?' or 'Do I need to upload my ID?'). I'm here to help!";
}
