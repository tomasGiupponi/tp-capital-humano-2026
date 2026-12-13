import { apiFetch } from "@/lib/api";
import type {
    CredencialesLoginPayload,
    ResultadoLoginResponse,
} from "../types/auth";

export async function autenticarUsuario(
    payload: CredencialesLoginPayload
): Promise<ResultadoLoginResponse> {
    return apiFetch<ResultadoLoginResponse>(
        "/api/auth/login",
        {
            method: "POST",
            body: JSON.stringify(payload),
        },
        payload.tipoAcceso === "CONSULTOR"
            ? "El usuario o la contraseña no son válidos"
            : "Los datos ingresados no son válidos o no existe un cuestionario para el Candidato"
    );
}
