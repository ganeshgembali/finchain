
import "server-only";

import { cookies } from "next/headers";

export type AppRole = "borrower" | "lender" | "admin" | "auditor";

export interface AuthenticatedUser {
    role: AppRole;
    name?: string;
    email?: string;
}

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
    return typeof value === "object" && value !== null;
}

function getUserFromResponse(payload: unknown): AuthenticatedUser | null {
    if (!isRecord(payload)) return null;

    const data = isRecord(payload.data) ? payload.data : null;

    const user = isRecord(payload.user)
        ? payload.user
        : data && isRecord(data.user)
            ? data.user
            : data ?? payload;

    const rawRole = user.role ?? payload.role;

    if (typeof rawRole !== "string") return null;

    const role = rawRole.toLowerCase();

    if (
        role !== "borrower" &&
        role !== "lender" &&
        role !== "admin" &&
        role !== "auditor"
    ) {
        return null;
    }

    return {
        role,
        name: typeof user.name === "string" ? user.name : undefined,
        email: typeof user.email === "string" ? user.email : undefined,
    };
}

export async function getAuthenticatedUser(): Promise<AuthenticatedUser | null> {
    // MOCK:
    if (process.env.NODE_ENV === "development") {
        switch (process.env.DEMO_AUTH_ROLE) {
            case "borrower":
                return {
                    role: "borrower",
                    name: "Demo Borrower",
                };

            case "lender":
                return {
                    role: "lender",
                    name: "Demo Lender",
                };

            case "admin":
                return {
                    role: "admin",
                    name: "Demo Administrator",
                };

            case "auditor":
                return {
                    role: "auditor",
                    name: "Demo Auditor",
                };

            default:
                break;
        }
    }

    // --- MOCK - COMPLETE ----

    const cookieStore = await cookies();
    const cookieHeader = cookieStore.toString();

    if (!cookieHeader) return null;

    const apiBaseUrl = (
        process.env.API_BASE_URL ?? "http://localhost:5000/api/v1"
    ).replace(/\/$/, "");

    try {
        const response = await fetch(`${apiBaseUrl}/auth/me`, {
            method: "GET",
            headers: {
                Cookie: cookieHeader,
                Accept: "application/json",
            },
            cache: "no-store",
        });

        if (!response.ok) return null;

        const payload: unknown = await response.json();

        return getUserFromResponse(payload);
    } catch {
        return null;
    }
}
