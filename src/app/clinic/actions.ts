"use server";

import db from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function getDashboardData() {
  try {
    const session = await getSession();
    let clinicId = session?.clinicId;

    if (!clinicId) {
      // Fallback for demo
      const fallbackClinic = await db.clinic.findFirst();
      clinicId = fallbackClinic?.id;
    }

    if (!clinicId) {
      throw new Error("No clinic found. Please run seeding.");
    }

    // 1. Fetch appointments
    const appointments = await db.appointment.findMany({
      where: { clinicId },
      include: {
        patient: true,
        insurance: true,
        consents: true,
        documents: true,
        clinic: true,
      },
      orderBy: { dateTime: "asc" },
    });

    // 2. Fetch automation rules
    const rules = await db.automationRule.findMany({
      where: { clinicId },
    });

    // 3. Fetch audit logs (last 20)
    const logs = await db.auditLog.findMany({
      where: { clinicId },
      orderBy: { timestamp: "desc" },
      take: 20,
    });

    // 4. Calculate Analytics
    const totalAppointments = appointments.length;
    const completedIntakes = appointments.filter((a) => a.intakeStatus === "COMPLETED").length;
    const inProgressIntakes = appointments.filter((a) => a.intakeStatus === "IN_PROGRESS").length;
    const notStartedIntakes = appointments.filter((a) => a.intakeStatus === "NOT_STARTED").length;

    const completionRate = totalAppointments > 0 ? Math.round((completedIntakes / totalAppointments) * 100) : 0;
    
    // Sum of all document counts
    const totalDocs = appointments.reduce((acc, curr) => acc + curr.documents.length, 0);

    // CSAT Feedback aggregates
    const feedbacks = await db.patientFeedback.findMany({});
    const totalFeedbacks = feedbacks.length;
    const avgRating = totalFeedbacks > 0 
      ? Number((feedbacks.reduce((acc, curr) => acc + curr.rating, 0) / totalFeedbacks).toFixed(1)) 
      : 5.0;
    const avgEase = totalFeedbacks > 0 
      ? Number((feedbacks.reduce((acc, curr) => acc + curr.easeOfUse, 0) / totalFeedbacks).toFixed(1)) 
      : 5.0;
    const avgClarity = totalFeedbacks > 0 
      ? Number((feedbacks.reduce((acc, curr) => acc + curr.clarity, 0) / totalFeedbacks).toFixed(1)) 
      : 5.0;

    return {
      success: true,
      appointments,
      rules,
      logs,
      metrics: {
        totalAppointments,
        completedIntakes,
        inProgressIntakes,
        notStartedIntakes,
        completionRate,
        totalDocs,
        totalFeedbacks,
        avgRating,
        avgEase,
        avgClarity,
      },
      user: session,
    };
  } catch (error: any) {
    console.error("getDashboardData Error:", error);
    return { error: error.message || "Failed to load dashboard metrics." };
  }
}

export async function triggerManualReminder(appointmentId: string, channel: "SMS" | "EMAIL") {
  try {
    const session = await getSession();
    const appt = await db.appointment.findUnique({
      where: { id: appointmentId },
      include: { patient: true, clinic: true },
    });

    if (!appt) {
      throw new Error("Appointment not found.");
    }

    // Write to audit log
    await db.auditLog.create({
      data: {
        clinicId: appt.clinicId,
        userId: session?.userId || null,
        userEmail: session?.email || "System Nudger",
        action: `MANUAL_REMINDER_${channel}`,
        details: `Dispatched manual ${channel} intake form reminder to patient ${appt.patient.firstName} ${appt.patient.lastName} (${appt.patient.phone || appt.patient.email}).`,
      },
    });

    return { success: true };
  } catch (error: any) {
    console.error("triggerManualReminder Error:", error);
    return { error: error.message || "Failed to send manual reminder notification." };
  }
}

export async function updateInsuranceStatus(insuranceId: string, status: "VERIFIED" | "REJECTED" | "PENDING") {
  try {
    const session = await getSession();
    const insurance = await db.insurance.findUnique({
      where: { id: insuranceId },
      include: { appointment: { include: { patient: true } } },
    });

    if (!insurance) {
      throw new Error("Insurance profile not found.");
    }

    const updated = await db.insurance.update({
      where: { id: insuranceId },
      data: { status },
    });

    // Write to audit log
    await db.auditLog.create({
      data: {
        clinicId: insurance.appointment.clinicId,
        userId: session?.userId || null,
        userEmail: session?.email || "Staff Validator",
        action: `INSURANCE_STATUS_UPDATE_${status}`,
        details: `Updated insurance status for ${insurance.appointment.patient.firstName} ${insurance.appointment.patient.lastName} to ${status}.`,
      },
    });

    return { success: true, insurance: updated };
  } catch (error: any) {
    console.error("updateInsuranceStatus Error:", error);
    return { error: error.message || "Failed to update insurance status." };
  }
}

export async function toggleAutomationRule(ruleId: string, active: boolean) {
  try {
    const session = await getSession();
    const rule = await db.automationRule.findUnique({
      where: { id: ruleId },
    });

    if (!rule) {
      throw new Error("Rule not found.");
    }

    await db.automationRule.update({
      where: { id: ruleId },
      data: { active },
    });

    // Write to audit log
    await db.auditLog.create({
      data: {
        clinicId: rule.clinicId,
        userId: session?.userId || null,
        userEmail: session?.email || "System Configurator",
        action: `AUTOMATION_RULE_TOGGLE_${active ? "ON" : "OFF"}`,
        details: `Toggled automation rule ${rule.trigger} to ${active ? "active" : "inactive"}.`,
      },
    });

    return { success: true };
  } catch (error: any) {
    console.error("toggleAutomationRule Error:", error);
    return { error: error.message || "Failed to update automation rule state." };
  }
}

export async function updateClinicBranding(
  clinicId: string,
  data: { name: string; address?: string; phone?: string; logoUrl?: string; primaryColor?: string }
) {
  try {
    const session = await getSession();
    const updated = await db.clinic.update({
      where: { id: clinicId },
      data: {
        name: data.name,
        address: data.address || null,
        phone: data.phone || null,
        logoUrl: data.logoUrl || null,
        primaryColor: data.primaryColor || "#0f766e",
      },
    });

    // Write to audit log
    await db.auditLog.create({
      data: {
        clinicId,
        userId: session?.userId || null,
        userEmail: session?.email || "System Configurator",
        action: "CLINIC_BRANDING_UPDATED",
        details: `Updated clinic branding color to ${data.primaryColor} and name to ${data.name}.`,
      },
    });

    return { success: true, clinic: updated };
  } catch (error: any) {
    console.error("updateClinicBranding Error:", error);
    return { error: error.message || "Failed to update clinic settings." };
  }
}

