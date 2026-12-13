package com.grupo_3.tp_capital_humano.infrastructure.adapters.out.external;

import java.util.Optional;

import org.springframework.stereotype.Component;

import com.grupo_3.tp_capital_humano.domain.model.entities.Consultor;
import com.grupo_3.tp_capital_humano.infrastructure.adapters.out.persistence.repositories.ConsultorJpaRepository;

import lombok.RequiredArgsConstructor;

/**
 * Adaptador externo que simula la autenticación de consultores contra el
 * directorio corporativo LDAP contrastando las credenciales contra la tabla
 * {@code usuario_consultor} (Patrón Adapter — CU 01).
 */
@Component
@RequiredArgsConstructor
public class AdaptadorLDAP {

    private static final int MAX_LONGITUD_USUARIO = 15;
    private static final int MAX_LONGITUD_PASSWORD = 20;

    private final ConsultorJpaRepository consultorRepository;

    /**
     * Valida en el directorio LDAP simulado si el nombre de usuario y la contraseña
     * corresponden a un consultor habilitado y cumplen las longitudes máximas (15 y 20).
     *
     * @param usuario  identificador del consultor (comparación insensible a mayúsculas).
     * @param password contraseña ingresada por el consultor.
     * @return {@code true} si las credenciales son válidas; {@code false} en caso contrario.
     */
    public boolean validarCredenciales(String usuario, String password) {
        return autenticarConsultor(usuario, password).isPresent();
    }

    /**
     * Busca y autentica al consultor en el directorio LDAP simulado delegando la
     * verificación de reglas y contraseña en {@link Consultor#autenticar(String)}.
     *
     * @param usuario  identificador del consultor.
     * @param password contraseña ingresada.
     * @return {@link Optional} con la entidad {@link Consultor} si la autenticación es exitosa.
     */
    public Optional<Consultor> autenticarConsultor(String usuario, String password) {
        if (usuario == null || password == null) {
            return Optional.empty();
        }

        String usuarioNormalizado = usuario.trim();
        if (usuarioNormalizado.isEmpty()
                || usuarioNormalizado.length() > MAX_LONGITUD_USUARIO
                || password.isBlank()
                || password.length() > MAX_LONGITUD_PASSWORD) {
            return Optional.empty();
        }

        return consultorRepository.findByNombreUsuarioIgnoreCase(usuarioNormalizado)
                .filter(consultor -> consultor.autenticar(password));
    }
}
