"use server";

import db from "@/lib/db";
import { getSession } from "@/lib/auth";

export interface FormFieldInput {
  id?: string;
  label: string;
  type: string;
  isRequired: boolean;
  options?: string;
  order: number;
}

export async function getFormTemplate() {
  try {
    // Get session to identify clinic
    const session = await getSession();
    let clinic = null;

    if (session) {
      clinic = await db.clinic.findUnique({
        where: { id: session.clinicId },
      });
    }

    if (!clinic) {
      // Fallback to first clinic for demo purposes
      clinic = await db.clinic.findFirst();
    }

    if (!clinic) {
      throw new Error("No clinic found. Run seeding first.");
    }

    let form = await db.form.findFirst({
      where: { clinicId: clinic.id, isDefault: true },
      include: {
        fields: {
          orderBy: { order: "asc" },
        },
      },
    });

    if (!form) {
      // Create a default one if it doesn't exist
      form = await db.form.create({
        data: {
          clinicId: clinic.id,
          name: "Standard Patient Dental Intake Form",
          isDefault: true,
        },
        include: {
          fields: {
            orderBy: { order: "asc" },
          },
        },
      });
    }

    return { success: true, form, clinic };
  } catch (error: any) {
    console.error("getFormTemplate Error:", error);
    return { error: error.message || "Failed to load form template." };
  }
}

export async function saveFormTemplate(name: string, description: string, fields: FormFieldInput[]) {
  try {
    const session = await getSession();
    let clinicId = session?.clinicId;

    if (!clinicId) {
      const fallbackClinic = await db.clinic.findFirst();
      clinicId = fallbackClinic?.id;
    }

    if (!clinicId) {
      throw new Error("No clinic found to save form template.");
    }

    // Find default form or create one
    let form = await db.form.findFirst({
      where: { clinicId, isDefault: true },
    });

    if (form) {
      // Update form metadata
      form = await db.form.update({
        where: { id: form.id },
        data: { name, description },
      });
    } else {
      form = await db.form.create({
        data: {
          clinicId,
          name,
          description,
          isDefault: true,
        },
      });
    }

    // Re-create form fields to keep it clean (in transactional safety)
    await db.$transaction([
      db.formField.deleteMany({
        where: { formId: form.id },
      }),
      db.formField.createMany({
        data: fields.map((f, index) => ({
          formId: form!.id,
          label: f.label,
          type: f.type,
          isRequired: f.isRequired,
          options: f.options || null,
          order: index,
        })),
      }),
      // Log this action to AuditLog
      db.auditLog.create({
        data: {
          clinicId,
          userId: session?.userId || null,
          userEmail: session?.email || "System Administrator",
          action: "UPDATE_FORM_TEMPLATE",
          details: `Updated form template "${name}" with ${fields.length} fields.`,
        },
      }),
    ]);

    return { success: true, formId: form.id };
  } catch (error: any) {
    console.error("saveFormTemplate Error:", error);
    return { error: error.message || "Failed to save form template." };
  }
}
