package com.grupo_3.tp_capital_humano.application.ports.in;

import com.grupo_3.tp_capital_humano.application.dto.OrdenMeritoDTO;

public interface ServicioOrdenMerito {
    OrdenMeritoDTO generarOrdenMerito(String puestoCodigo);
}
