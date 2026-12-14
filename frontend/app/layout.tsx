import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { AppShell } from "@/components/layout/AppShell";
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
        "Plataforma de evaluación de competencias técnicas y actitudinales de Consultora Capit@l Humano.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
    return (
        <html
            lang="es"
            className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
        >
            <body className="min-h-full bg-slate-50 text-slate-900 font-sans">
                <AppShell>{children}</AppShell>
            </body>
        </html>
    );
}
