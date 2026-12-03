package com.grupo_3.tp_capital_humano.application.ports.out.integration;

import com.grupo_3.tp_capital_humano.application.dto.RegistroImportacionDTO;

public interface ImportacionCandidatos {
    RegistroImportacionDTO importarCandidatos(String rutaArchivo);
}
