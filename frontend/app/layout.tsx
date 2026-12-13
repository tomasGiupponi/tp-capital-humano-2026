import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Navbar } from "@/components/layout/Navbar";
import "./globals.css";

const geistSans = Geist({
    variable: "--font-geist-sans",
    subsets: ["latin"],
});

const geistMono = Geist_Mono({
    variable: "--font-geist-mono",
    subsets: ["latin"],
});

export const metadata: Metadata = {
    title: "Capit@l Humano — Gestión de Evaluaciones de Perfiles",
    description:
        "Plataforma de evaluación de competencias técnicas y actitudinales — DESO 2026 (Grupo 3).",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
    return (
        <html
            lang="es"
            className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
        >
            <body className="min-h-full flex flex-col bg-[#FFFFFF] text-[#020202]">
                <Navbar />
                <div className="flex-1 flex flex-col">{children}</div>
            </body>
        </html>
    );
}
