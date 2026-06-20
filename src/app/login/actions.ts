"use server";

import db from "@/lib/db";
import { verifyPassword, setSession, deleteSession } from "@/lib/auth";

export async function loginAction(state: any, formData: FormData) {
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;

  if (!email || !password) {
    return { error: "Please enter both email and password." };
  }

  try {
    const user = await db.user.findUnique({
      where: { email },
    });

    if (!user) {
      return { error: "Invalid email or password. Use receptionist@intakeflow.com or doctor@intakeflow.com (password: password123)" };
    }

    const isValid = await verifyPassword(password, user.passwordHash);
    if (!isValid) {
      return { error: "Invalid email or password." };
    }

    // Set the cookie session
    await setSession({
      id: user.id,
      email: user.email,
      role: user.role,
      clinicId: user.clinicId,
      name: user.name,
    });

    return { success: true, role: user.role };
  } catch (error: any) {
    console.error("Login Action Error:", error);
    return { error: "An unexpected error occurred during login. Please try again." };
  }
}

export async function logoutAction() {
  await deleteSession();
  return { success: true };
}
