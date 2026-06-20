import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database...");

  // Clear existing database to ensure idempotency
  await prisma.patientFeedback.deleteMany({});
  await prisma.auditLog.deleteMany({});
  await prisma.automationRule.deleteMany({});
  await prisma.consent.deleteMany({});
  await prisma.document.deleteMany({});
  await prisma.insurance.deleteMany({});
  await prisma.formResponse.deleteMany({});
  await prisma.appointment.deleteMany({});
  await prisma.formField.deleteMany({});
  await prisma.form.deleteMany({});
  await prisma.patient.deleteMany({});
  // We keep users and clinic but upsert them safely

  // 1. Create a Demo Clinic
  const clinic = await prisma.clinic.upsert({
    where: { slug: "intakeflow-dental" },
    update: {},
    create: {
      name: "IntakeFlow Dental Care",
      slug: "intakeflow-dental",
      address: "123 Medical Plaza, Suite 400, New York, NY 10001",
      phone: "(555) 019-2834",
      primaryColor: "#0f766e", // Teal 700
    },
  });
  console.log(`- Clinic created: ${clinic.name}`);

  // 2. Hash Password
  const passwordHash = await bcrypt.hash("password123", 10);

  // 3. Create Users
  const staff = await prisma.user.upsert({
    where: { email: "receptionist@intakeflow.com" },
    update: {},
    create: {
      email: "receptionist@intakeflow.com",
      passwordHash,
      name: "Alice Smith",
      role: "STAFF",
      clinicId: clinic.id,
    },
  });
  console.log(`- Staff user created: ${staff.email}`);

  const doctor = await prisma.user.upsert({
    where: { email: "doctor@intakeflow.com" },
    update: {},
    create: {
      email: "doctor@intakeflow.com",
      passwordHash,
      name: "Dr. Robert Chen",
      role: "DOCTOR",
      clinicId: clinic.id,
    },
  });
  console.log(`- Doctor user created: ${doctor.email}`);

  // 4. Create Default Intake Form
  const form = await prisma.form.create({
    data: {
      clinicId: clinic.id,
      name: "Standard Patient Dental Intake Form",
      description: "Required for all new patients undergoing dental cleanings, checkups, or surgeries.",
      isDefault: true,
    },
  });

  const fieldsData = [
    { label: "Full Name", type: "TEXT", isRequired: true, order: 0 },
    { label: "Date of Birth", type: "TEXT", isRequired: true, order: 1 },
    { label: "Contact Phone", type: "TEXT", isRequired: true, order: 2 },
    { label: "Email Address", type: "TEXT", isRequired: true, order: 3 },
    { label: "Medical Conditions", type: "TEXTAREA", isRequired: false, order: 4 },
    { label: "Drug & Food Allergies", type: "TEXTAREA", isRequired: false, order: 5 },
    { label: "Current Medications", type: "TEXTAREA", isRequired: false, order: 6 },
    { label: "Last Dental Visit", type: "DROPDOWN", options: "Less than 6 months ago,6-12 months ago,1-2 years ago,Over 2 years ago", isRequired: true, order: 7 },
    { label: "Main Dental Concern / Reason for Visit", type: "TEXTAREA", isRequired: true, order: 8 },
    { label: "Current Pain Level (0-10)", type: "DROPDOWN", options: "0 (No pain),1-3 (Mild),4-6 (Moderate),7-10 (Severe)", isRequired: true, order: 9 },
    { label: "Patient Signature", type: "SIGNATURE", isRequired: true, order: 10 },
  ];

  const formFields = [];
  for (const field of fieldsData) {
    const f = await prisma.formField.create({
      data: {
        formId: form.id,
        label: field.label,
        type: field.type,
        isRequired: field.isRequired,
        options: field.options,
        order: field.order,
      },
    });
    formFields.push(f);
  }
  console.log(`- Created ${formFields.length} form fields`);

  // 5. Create Patients & Appointments
  // Patient 1: Completed Intake (Sarah Jenkins)
  const patient1 = await prisma.patient.create({
    data: {
      firstName: "Sarah",
      lastName: "Jenkins",
      email: "sarah.j@example.com",
      phone: "(555) 432-8765",
      dob: "1992-08-14",
      address: "742 Evergreen Terrace, Springfield",
      gender: "Female",
      clinicId: clinic.id,
    },
  });

  const appt1 = await prisma.appointment.create({
    data: {
      dateTime: new Date(Date.now() + 2 * 60 * 60 * 1000), // 2 hours from now
      reason: "Dental implant consultation & exam",
      status: "SCHEDULED",
      intakeStatus: "COMPLETED",
      token: "sarah-implant-token-xyz123",
      patientId: patient1.id,
      clinicId: clinic.id,
      aiSummary: JSON.stringify({
        mainConcern: "Wants consultation for dental implant on lower left molar.",
        medicalHistory: "Diagnosed with Type 2 diabetes in 2021, controlled with Metformin. No bleeding disorders.",
        allergies: "Severe allergy to Penicillin (hives, difficulty breathing).",
        insuranceInfo: "Aetna Dental PPO, Member ID: AE-99881, Group ID: GR-445, Status: Verified.",
        importantNotes: "Patient has moderate dental anxiety. Prefers morning appointments. Wants explanation of implant bone grafting.",
      }),
      readinessScore: 100,
      riskFlags: JSON.stringify(["Penicillin Allergy: Avoid penicillin and amoxicillin prescriptions", "Type 2 Diabetes: Monitor blood sugar and healing timeline"]),
      recQuestions: JSON.stringify([
        "Confirm history and severity of Penicillin reaction (hives vs anaphylaxis)",
        "Ask if glucose levels are stable and managed on current Metformin dosage",
        "Verify if she has had dental bone grafting in previous root canals"
      ]),
      prepChecklist: JSON.stringify([
        "Confirm verified Aetna Dental PPO insurance details in PMS",
        "Label Penicillin Allergy warnings in physical chart files",
        "Consult Dr. Chen on diabetic patient pre-op instructions"
      ]),
    },
  });

  // Create form responses for Sarah
  const responsesData1 = [
    { label: "Full Name", val: "Sarah Jenkins" },
    { label: "Date of Birth", val: "1992-08-14" },
    { label: "Contact Phone", val: "(555) 432-8765" },
    { label: "Email Address", val: "sarah.j@example.com" },
    { label: "Medical Conditions", val: "Type 2 Diabetes. Diagnosed 2021. Managed with diet & oral medication." },
    { label: "Drug & Food Allergies", val: "Allergic to Penicillin. Causes hives." },
    { label: "Current Medications", val: "Metformin 500mg (once daily)." },
    { label: "Last Dental Visit", val: "6-12 months ago" },
    { label: "Main Dental Concern / Reason for Visit", val: "I lost my lower left molar last year and want to see if I can get a dental implant." },
    { label: "Current Pain Level (0-10)", val: "1-3 (Mild)" },
    { label: "Patient Signature", val: "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxMDAiIGhlaWdodD0iNDAiPjx0ZXh0IHg9IjEwIiB5PSIyNSIgZm9udC1mYW1pbHk9IkN1cnNpdmUiIGZvbnQtc2l6ZT0iMjAiIGZpbGw9IiMwZjcwNmUiPlNhcmFoIEplbmtpbnM8L3RleHQ+PC9zdmc+" },
  ];

  for (const resp of responsesData1) {
    const fld = formFields.find((f) => f.label === resp.label);
    if (fld) {
      await prisma.formResponse.create({
        data: {
          appointmentId: appt1.id,
          fieldId: fld.id,
          value: resp.val,
        },
      });
    }
  }

  // Create Insurance for Sarah
  await prisma.insurance.create({
    data: {
      appointmentId: appt1.id,
      provider: "Aetna",
      memberId: "AE-99881",
      groupNumber: "GR-445",
      status: "VERIFIED",
    },
  });

  // Create Consent for Sarah
  await prisma.consent.create({
    data: {
      appointmentId: appt1.id,
      title: "Treatment and Consent Disclosures",
      agreed: true,
      signatureData: "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxMDAiIGhlaWdodD0iNDAiPjx0ZXh0IHg9IjEwIiB5PSIyNSIgZm9udC1mYW1pbHk9IkN1cnNpdmUiIGZvbnQtc2l6ZT0iMjAiIGZpbGw9IiMwZjcwNmUiPlNhcmFoIEplbmtpbnM8L3RleHQ+PC9zdmc+",
    },
  });

  // Create document for Sarah
  await prisma.document.create({
    data: {
      appointmentId: appt1.id,
      name: "Sarah_ID_Card.png",
      url: "/uploads/mock-id.png",
      category: "ID",
    },
  });

  // Create Patient Feedback for Sarah
  await prisma.patientFeedback.create({
    data: {
      appointmentId: appt1.id,
      rating: 5,
      easeOfUse: 5,
      clarity: 5,
      comments: "The AI Pre-Visit conversational interview was incredibly easy and fast! Much better than writing out PDF files. Microphone feature worked great.",
    },
  });

  // Patient 2: In-Progress Intake (John Doe)
  const patient2 = await prisma.patient.create({
    data: {
      firstName: "John",
      lastName: "Doe",
      email: "john.doe@example.com",
      phone: "(555) 123-4567",
      dob: "1985-03-22",
      address: "123 Main St, Anytown",
      gender: "Male",
      clinicId: clinic.id,
    },
  });

  const appt2 = await prisma.appointment.create({
    data: {
      dateTime: new Date(Date.now() + 4 * 60 * 60 * 1000), // 4 hours from now
      reason: "Routine 6-month cleaning & checkup",
      status: "SCHEDULED",
      intakeStatus: "IN_PROGRESS",
      token: "john-cleaning-token-abc987",
      patientId: patient2.id,
      clinicId: clinic.id,
      readinessScore: 60,
      riskFlags: JSON.stringify([]),
      recQuestions: JSON.stringify(["Check if patient experienced sensitivity during cleaning in past 6 months"]),
      prepChecklist: JSON.stringify(["Pre-verify Cigna Dental insurance card (status: Pending)", "Conduct visual gums assessment"]),
    },
  });

  const responsesData2 = [
    { label: "Full Name", val: "John Doe" },
    { label: "Date of Birth", val: "1985-03-22" },
    { label: "Contact Phone", val: "(555) 123-4567" },
    { label: "Email Address", val: "john.doe@example.com" },
    { label: "Medical Conditions", val: "None" },
    { label: "Drug & Food Allergies", val: "None reported" },
    { label: "Current Medications", val: "None" },
    { label: "Last Dental Visit", val: "Less than 6 months ago" },
    { label: "Main Dental Concern / Reason for Visit", val: "Just coming in for my regular dental hygiene cleaning and basic visual check." },
    { label: "Current Pain Level (0-10)", val: "0 (No pain)" },
  ];

  for (const resp of responsesData2) {
    const fld = formFields.find((f) => f.label === resp.label);
    if (fld) {
      await prisma.formResponse.create({
        data: {
          appointmentId: appt2.id,
          fieldId: fld.id,
          value: resp.val,
        },
      });
    }
  }

  // Insurance is incomplete/pending for John
  await prisma.insurance.create({
    data: {
      appointmentId: appt2.id,
      provider: "Cigna Dental",
      memberId: "CG-12345",
      status: "PENDING",
    },
  });

  // Patient 3: Not Started Intake (Emily Davis)
  const patient3 = await prisma.patient.create({
    data: {
      firstName: "Emily",
      lastName: "Davis",
      email: "emily.davis@example.com",
      phone: "(555) 876-5432",
      dob: "1978-11-05",
      address: "99 Hillside Ave, Queens",
      gender: "Female",
      clinicId: clinic.id,
    },
  });

  await prisma.appointment.create({
    data: {
      dateTime: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours from now (tomorrow)
      reason: "Emergency crown replacement",
      status: "SCHEDULED",
      intakeStatus: "NOT_STARTED",
      token: "emily-crown-token-def456",
      patientId: patient3.id,
      clinicId: clinic.id,
      readinessScore: 0,
      riskFlags: JSON.stringify([]),
      recQuestions: JSON.stringify([]),
      prepChecklist: JSON.stringify([]),
    },
  });

  // 6. Create Automation Rules
  await prisma.automationRule.createMany({
    data: [
      {
        clinicId: clinic.id,
        trigger: "APPOINTMENT_CREATED",
        actionType: "SEND_SMS",
        templateText: "Hello {PatientName}, your appointment at IntakeFlow Dental is confirmed. Please complete your secure digital health forms here: {IntakeUrl}",
        active: true,
      },
      {
        clinicId: clinic.id,
        trigger: "REMINDER_24H",
        actionType: "SEND_EMAIL",
        templateText: "Reminder: Your appointment is in 24 hours. Please complete any missing intake documents or signatures to speed up your intake: {IntakeUrl}",
        active: true,
      },
      {
        clinicId: clinic.id,
        trigger: "INTAKE_COMPLETED",
        actionType: "NOTIFY_STAFF",
        templateText: "Patient {PatientName} has completed their intake forms. AI Summary and verified insurance profiles are ready for review.",
        active: true,
      },
    ],
  });
  console.log("- Automation rules created");

  console.log("Seeding complete! Usernames are receptionist@intakeflow.com and doctor@intakeflow.com (password: password123)");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
