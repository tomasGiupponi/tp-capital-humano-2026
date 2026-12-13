package com.grupo_3.tp_capital_humano.application.dto;

import java.util.UUID;

import com.grupo_3.tp_capital_humano.domain.model.enums.TipoAcceso;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * DTO de respuesta de autenticación (CU 01) con el estado de acceso y los datos
 * de sesión correspondientes al perfil autenticado (Consultor o Candidato).
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ResultadoLoginDTO {

    /** Indica si las credenciales fueron validadas correctamente. */
    private boolean autenticado;

    /** Perfil de acceso con el cual se intentó iniciar sesión. */
    private TipoAcceso tipoAcceso;

    /** Identificador único del consultor autenticado (solo perfil {@code CONSULTOR}). */
    private UUID consultorId;

    /** Nombre de usuario normalizado del consultor autenticado. */
    private String nombreUsuario;

    /** Identificador único del cuestionario habilitado (solo perfil {@code CANDIDATO}). */
    private UUID cuestionarioId;

    /** Clave del cuestionario asociado al candidato autenticado. */
    private String claveCuestionario;
}
