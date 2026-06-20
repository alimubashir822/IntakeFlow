"use server";

import db from "@/lib/db";
import { generatePatientSummary, analyzeClinicalInsights } from "@/lib/ai";

export async function getIntakeData(token: string) {
  try {
    const appointment = await db.appointment.findUnique({
      where: { token },
      include: {
        patient: true,
        clinic: true,
        insurance: true,
        consents: true,
        documents: true,
      },
    });

    if (!appointment) {
      return { error: "Invalid secure intake link. Please check your text or email invitation." };
    }

    // Fetch the active intake form template for this clinic
    let form = await db.form.findFirst({
      where: { clinicId: appointment.clinicId, isDefault: true },
      include: {
        fields: {
          orderBy: { order: "asc" },
        },
      },
    });

    if (!form) {
      // If no form template, fetch first form in clinic or system
      form = await db.form.findFirst({
        include: {
          fields: {
            orderBy: { order: "asc" },
          },
        },
      });
    }

    return { success: true, appointment, form };
  } catch (error: any) {
    console.error("getIntakeData Error:", error);
    return { error: "Failed to retrieve patient intake records." };
  }
}

export interface SubmittedResponse {
  fieldId: string;
  value: string;
}

export async function submitIntakeData(
  token: string,
  responses: SubmittedResponse[],
  insuranceData?: { provider: string; memberId: string; groupNumber?: string; cardFrontUrl?: string },
  consentData?: { title: string; agreed: boolean; signatureData: string }
) {
  try {
    const appointment = await db.appointment.findUnique({
      where: { token },
      include: {
        patient: true,
      },
    });

    if (!appointment) {
      throw new Error("Appointment not found.");
    }

    // 1. Save Form Responses (Delete old ones for this appointment and write fresh ones)
    await db.formResponse.deleteMany({
      where: { appointmentId: appointment.id },
    });

    // Write new responses
    if (responses.length > 0) {
      await db.formResponse.createMany({
        data: responses.map((r) => ({
          appointmentId: appointment.id,
          fieldId: r.fieldId,
          value: r.value,
        })),
      });
    }

    // 2. Save Insurance details if provided
    if (insuranceData && insuranceData.provider && insuranceData.memberId) {
      await db.insurance.upsert({
        where: { appointmentId: appointment.id },
        update: {
          provider: insuranceData.provider,
          memberId: insuranceData.memberId,
          groupNumber: insuranceData.groupNumber || null,
          cardFrontUrl: insuranceData.cardFrontUrl || null,
          status: "PENDING", // reset status to pending for staff verification
        },
        create: {
          appointmentId: appointment.id,
          provider: insuranceData.provider,
          memberId: insuranceData.memberId,
          groupNumber: insuranceData.groupNumber || null,
          cardFrontUrl: insuranceData.cardFrontUrl || null,
          status: "PENDING",
        },
      });
    }

    // 3. Save Consent documents if provided
    if (consentData && consentData.signatureData) {
      await db.consent.create({
        data: {
          appointmentId: appointment.id,
          title: consentData.title,
          agreed: consentData.agreed,
          signatureData: consentData.signatureData,
        },
      });
    }

    // 4. Fetch the full responses back to feed the AI Patient Summary generator
    const updatedResponses = await db.formResponse.findMany({
      where: { appointmentId: appointment.id },
      include: { field: true },
    });

    // Helper map to find responses by field labels
    const getVal = (labelRegex: RegExp) => {
      const match = updatedResponses.find((r) => labelRegex.test(r.field.label));
      return match ? match.value : "";
    };

    // Calculate document counts
    const docCount = await db.document.count({
      where: { appointmentId: appointment.id },
    });

    // Generate AI Patient Summary Input
    const summaryInput = {
      patientName: `${appointment.patient.firstName} ${appointment.patient.lastName}`,
      dob: appointment.patient.dob,
      reason: appointment.reason,
      medicalConditions: getVal(/condition/i),
      allergies: getVal(/allerg/i),
      medications: getVal(/medication/i),
      lastDentalVisit: getVal(/last.*visit/i),
      painLevel: getVal(/pain/i),
      insuranceProvider: insuranceData?.provider || "",
      insuranceId: insuranceData?.memberId || "",
      insuranceStatus: "Pending Verification",
      documentCount: docCount + (insuranceData?.cardFrontUrl ? 1 : 0),
      consentSigned: consentData?.agreed || false,
    };

    // Compile clinical insights and readiness
    const insights = analyzeClinicalInsights(summaryInput);

    const aiSummaryJson = await generatePatientSummary(summaryInput);

    // 5. Update Appointment state with AI summary and advanced metrics
    await db.appointment.update({
      where: { id: appointment.id },
      data: {
        intakeStatus: "COMPLETED",
        aiSummary: aiSummaryJson,
        readinessScore: insights.readinessScore,
        riskFlags: JSON.stringify(insights.riskFlags),
        recQuestions: JSON.stringify(insights.recQuestions),
        prepChecklist: JSON.stringify(insights.prepChecklist),
      },
    });

    // 6. Create Audit Log entry
    await db.auditLog.create({
      data: {
        clinicId: appointment.clinicId,
        userId: null,
        userEmail: "System Automator",
        action: "PATIENT_INTAKE_SUBMITTED",
        details: `Intake forms submitted by patient ${appointment.patient.firstName} ${appointment.patient.lastName}. Readiness: ${insights.readinessScore}%, Risk Flags: ${insights.riskFlags.length}.`,
      },
    });

    return { success: true };
  } catch (error: any) {
    console.error("submitIntakeData Error:", error);
    return { error: error.message || "Failed to submit patient intake." };
  }
}

export async function uploadPatientDocument(token: string, name: string, base64Data: string, category: string) {
  try {
    const appointment = await db.appointment.findUnique({
      where: { token },
    });

    if (!appointment) {
      throw new Error("Invalid token.");
    }

    const doc = await db.document.create({
      data: {
        appointmentId: appointment.id,
        name,
        url: base64Data, // Save base64 directly in SQLite for standalone simplicity
        category,
      },
    });

    return { success: true, document: doc };
  } catch (error: any) {
    console.error("uploadPatientDocument Error:", error);
    return { error: error.message || "Failed to upload document." };
  }
}

export async function submitFeedbackAction(
  token: string,
  rating: number,
  easeOfUse: number,
  clarity: number,
  comments?: string
) {
  try {
    const appointment = await db.appointment.findUnique({
      where: { token },
    });

    if (!appointment) {
      throw new Error("Appointment not found.");
    }

    await db.patientFeedback.create({
      data: {
        appointmentId: appointment.id,
        rating,
        easeOfUse,
        clarity,
        comments: comments || null,
      },
    });

    // Log feedback submission
    await db.auditLog.create({
      data: {
        clinicId: appointment.clinicId,
        userId: null,
        userEmail: "System Automator",
        action: "PATIENT_FEEDBACK_SUBMITTED",
        details: `CSAT feedback registered for patient appointment. Rating: ${rating}/5, Ease: ${easeOfUse}/5, Clarity: ${clarity}/5.`,
      },
    });

    return { success: true };
  } catch (error: any) {
    console.error("submitFeedbackAction Error:", error);
    return { error: error.message || "Failed to submit feedback." };
  }
}
