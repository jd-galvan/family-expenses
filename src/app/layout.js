import { Manrope } from "next/font/google";
import "./globals.css";

const appSans = Manrope({
  variable: "--font-app-sans",
  subsets: ["latin"],
});

export const metadata = {
  title: "Family Expenses - Gestión de finanzas familiares",
  description: "Aplicación para gestionar los gastos familiares de forma segura y sencilla",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }) {
  return (
    <html lang="es">
      <body className={appSans.variable} suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
