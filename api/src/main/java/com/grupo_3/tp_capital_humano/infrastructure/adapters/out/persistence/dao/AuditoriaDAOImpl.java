package com.grupo_3.tp_capital_humano.infrastructure.adapters.out.persistence.dao;

import org.springframework.stereotype.Repository;

import com.grupo_3.tp_capital_humano.application.ports.out.persistence.AuditoriaDAO;
import com.grupo_3.tp_capital_humano.domain.patterns.audit.RegistroAuditoria;
import com.grupo_3.tp_capital_humano.domain.patterns.audit.RegistroEjecucion;
import com.grupo_3.tp_capital_humano.infrastructure.adapters.out.persistence.repositories.RegistroAuditoriaJpaRepository;
import com.grupo_3.tp_capital_humano.infrastructure.adapters.out.persistence.repositories.RegistroEjecucionJpaRepository;

import lombok.RequiredArgsConstructor;

@Repository
@RequiredArgsConstructor
public class AuditoriaDAOImpl implements AuditoriaDAO {
    private final RegistroAuditoriaJpaRepository registroAuditoriaRepo;
    private final RegistroEjecucionJpaRepository registroEjecucionRepo;

    @Override
    public void registrar(RegistroAuditoria registroAuditoria) {
        registroAuditoriaRepo.save(registroAuditoria);
    }

    @Override
    public void registrarEjecucion(RegistroEjecucion registroEjecucion) {
        registroEjecucionRepo.save(registroEjecucion);
    }

}
