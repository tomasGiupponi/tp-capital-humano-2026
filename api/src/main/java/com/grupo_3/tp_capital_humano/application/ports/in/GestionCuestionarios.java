package com.grupo_3.tp_capital_humano.application.ports.in;

import com.grupo_3.tp_capital_humano.application.dto.RespuestasBloqueDTO;
import com.grupo_3.tp_capital_humano.domain.model.entities.Cuestionario;

public interface GestionCuestionarios {
    Cuestionario iniciarCuestionario(String clave);

    void responderBloque(RespuestasBloqueDTO bloque);

    void finalizarCuestionario(Cuestionario cuestionario);

    void finalizarCuestionariosVencidos();
}
