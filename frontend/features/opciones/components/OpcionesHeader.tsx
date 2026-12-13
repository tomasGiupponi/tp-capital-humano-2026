import React from "react";
import { PageHeader } from "@/components/ui/PageHeader";

interface OpcionesHeaderProps {
    titulo: string;
    subtitulo?: string;
    mostrarUsuario?: boolean;
    acciones?: React.ReactNode;
}

export function OpcionesHeader({
    titulo,
    subtitulo,
    acciones,
}: OpcionesHeaderProps) {
    return (
        <div className="mx-auto w-full max-w-6xl px-4 pt-6 sm:px-6 lg:px-8">
            <PageHeader
                titulo={titulo}
                subtitulo={subtitulo}
                acciones={acciones}
            />
        </div>
    );
}
