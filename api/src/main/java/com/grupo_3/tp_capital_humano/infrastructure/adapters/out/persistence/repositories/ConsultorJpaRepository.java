package com.grupo_3.tp_capital_humano.infrastructure.adapters.out.persistence.repositories;

import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.grupo_3.tp_capital_humano.domain.model.entities.Consultor;

/**
 * Repositorio Spring Data JPA para la consulta de usuarios consultores
 * registrados en la tabla {@code usuario_consultor} (soporte de {@code AdaptadorLDAP} en CU 01).
 */
public interface ConsultorJpaRepository extends JpaRepository<Consultor, UUID> {

    /**
     * Busca un consultor por su nombre de usuario ignorando mayúsculas y minúsculas.
     *
     * @param nombreUsuario identificador de usuario ingresado en el login.
     * @return {@link Optional} con el consultor encontrado si existe.
     */
    Optional<Consultor> findByNombreUsuarioIgnoreCase(String nombreUsuario);
}
