package com.grupo_3.tp_capital_humano.infrastructure.adapters.out.persistence.dao;

import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Repository;

import com.grupo_3.tp_capital_humano.application.ports.out.persistence.CandidatoDAO;
import com.grupo_3.tp_capital_humano.domain.model.entities.Candidato;
import com.grupo_3.tp_capital_humano.infrastructure.adapters.out.persistence.repositories.CandidatoJpaRepository;

import lombok.RequiredArgsConstructor;

@Repository
@RequiredArgsConstructor
public class CandidatoDAOImpl implements CandidatoDAO {

    private final CandidatoJpaRepository candidatoRepo;

    public void importarMasivo(List<Candidato> candidatos) {
        candidatos.forEach(candidato -> candidatoRepo.save(candidato));
    }

    @Override
    public List<Candidato> buscarPorFiltros(String apellido, String nombre, Integer nroCandidato) {
        return candidatoRepo.findByApellidoAndNombreAndNroCandidato(apellido, nombre, nroCandidato);
    }

    @Override
    public Optional<Candidato> buscarPorNroCandidato(Integer nroCandidato) {
        return candidatoRepo.findById(nroCandidato);
    }
}
