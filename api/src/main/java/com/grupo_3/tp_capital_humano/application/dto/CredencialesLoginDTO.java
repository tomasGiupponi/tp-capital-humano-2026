package com.grupo_3.tp_capital_humano.application.dto;

import com.grupo_3.tp_capital_humano.domain.model.enums.TipoAcceso;
import com.grupo_3.tp_capital_humano.domain.model.enums.TipoDocumento;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * DTO de entrada con las credenciales de autenticación para Consultores (LDAP)
 * o Candidatos (documento y clave única de cuestionario) en el CU 01.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CredencialesLoginDTO {

    /** Tipo de acceso seleccionado: {@code CONSULTOR} o {@code CANDIDATO}. */
    @NotNull(message = "El tipo de acceso es obligatorio.")
    private TipoAcceso tipoAcceso;

    /** Identificador de usuario del consultor en LDAP (máximo 15 caracteres). */
    @Size(max = 15, message = "El nombre de usuario no puede superar los 15 caracteres.")
    private String usuario;

    /** Contraseña del consultor en LDAP (máximo 20 caracteres). */
    @Size(max = 20, message = "La contraseña no puede superar los 20 caracteres.")
    private String password;

    /** Tipo de documento del candidato ({@code DNI}, {@code LE}, {@code LC}, {@code PP}). */
    private TipoDocumento tipoDocumento;

    /** Número de documento del candidato. */
    @Size(max = 20, message = "El número de documento no puede superar los 20 caracteres.")
    private String nroDocumento;

    /** Clave alfanumérica única del cuestionario (8 caracteres). */
    @Size(max = 10, message = "La clave del cuestionario no puede superar los 10 caracteres.")
    private String clave;
}
