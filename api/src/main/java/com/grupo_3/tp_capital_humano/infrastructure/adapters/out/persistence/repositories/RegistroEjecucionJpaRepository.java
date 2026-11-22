package com.grupo_3.tp_capital_humano.infrastructure.adapters.out.persistence.repositories;

import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.grupo_3.tp_capital_humano.domain.patterns.audit.RegistroEjecucion;

public interface RegistroEjecucionJpaRepository extends JpaRepository<RegistroEjecucion, UUID> {

}
