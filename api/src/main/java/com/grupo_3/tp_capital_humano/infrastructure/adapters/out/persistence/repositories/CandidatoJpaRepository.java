package com.grupo_3.tp_capital_humano.infrastructure.adapters.out.persistence.repositories;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.grupo_3.tp_capital_humano.domain.model.entities.Candidato;

public interface CandidatoJpaRepository extends JpaRepository<Candidato, Integer> {
    List<Candidato> findByApellidoAndNombreAndNroCandidato(String apellido, String nombre, Integer nroCandidato);
}
