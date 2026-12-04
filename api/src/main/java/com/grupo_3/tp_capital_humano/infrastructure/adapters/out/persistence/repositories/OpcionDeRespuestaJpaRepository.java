package com.grupo_3.tp_capital_humano.infrastructure.adapters.out.persistence.repositories;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.grupo_3.tp_capital_humano.domain.model.entities.OpcionDeRespuesta;

public interface OpcionDeRespuestaJpaRepository extends JpaRepository<OpcionDeRespuesta, String> {
    List<OpcionDeRespuesta> findByNombreContainingIgnoreCaseAndActivaTrue(String nombre);
}
