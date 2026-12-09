package com.grupo_3.tp_capital_humano.infrastructure.adapters.out.persistence.dao;

import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import com.grupo_3.tp_capital_humano.application.ports.out.persistence.CandidatoDAO;
import com.grupo_3.tp_capital_humano.domain.model.entities.Candidato;
import com.grupo_3.tp_capital_humano.infrastructure.adapters.out.persistence.repositories.CandidatoJpaRepository;

import lombok.RequiredArgsConstructor;

@Repository
@RequiredArgsConstructor
public class CandidatoDAOImpl implements CandidatoDAO {

    private final CandidatoJpaRepository candidatoRepo;

    @Override
    @Transactional
    public void importarMasivo(List<Candidato> candidatos) {
        if (candidatos != null && !candidatos.isEmpty()) {
            candidatoRepo.saveAll(candidatos);
        }
    }

    @Override
    public List<Candidato> buscarPorFiltros(String apellido, String nombre, Integer nroCandidato) {
        return candidatoRepo.findByFiltros(apellido, nombre, nroCandidato);
    }

    @Override
    public Optional<Candidato> buscarPorNroCandidato(Integer nroCandidato) {
        return candidatoRepo.findById(nroCandidato);
    }
}
