package com.grupo_3.tp_capital_humano.application.service;

import com.grupo_3.tp_capital_humano.application.ports.out.persistence.AuditoriaDAO;
import com.grupo_3.tp_capital_humano.domain.patterns.audit.ObservadorAuditoria;
import com.grupo_3.tp_capital_humano.domain.patterns.audit.RegistroAuditoria;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class RegistradorAuditoria implements ObservadorAuditoria {
    private final AuditoriaDAO auditoriaDAO;

    @Override
    public void actualizar(RegistroAuditoria registro) {
        if (registro == null) {
            throw new IllegalArgumentException("El registro de auditoría no puede ser nulo.");
        }

        auditoriaDAO.registrar(registro);
    }
}
