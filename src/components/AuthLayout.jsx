import React from "react";
import { Link } from "react-router-dom";
import Logo from "@/components/Logo";
import { useTheme } from "@/components/ThemeProvider";
import { Moon, Sun, ArrowLeft } from "lucide-react";

export default function AuthLayout({ title, subtitle, footer, children, logoVariant = "color" }) {
  const { theme, toggleTheme } = useTheme();
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="flex items-center justify-between px-4 h-14">
        <Link to="/" className="flex items-center gap-2">
          <Logo variant="color" className="w-8 h-8" />
          <span className="font-heading font-extrabold">Lito</span>
        </Link>
        <button
          onClick={toggleTheme}
          className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-muted transition-colors"
          aria-label="Alternar tema"
        >
          {theme === "light" ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
        </button>
      </header>

      <div className="flex-1 flex items-center justify-center px-4 py-6">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <Logo variant={logoVariant} className="w-16 h-16 mx-auto mb-3 drop-shadow-sm" />
            <h1 className="text-3xl font-heading font-bold tracking-tight text-foreground">{title}</h1>
            {subtitle && <p className="text-muted-foreground mt-2">{subtitle}</p>}
          </div>
          <div className="bg-card rounded-3xl shadow-sm border border-border p-8">{children}</div>
          {footer && <p className="text-center text-sm text-muted-foreground mt-6">{footer}</p>}
          <Link
            to="/"
            className="mt-6 mx-auto flex items-center justify-center gap-1.5 text-sm font-bold text-muted-foreground hover:text-primary transition-colors w-fit"
          >
            <ArrowLeft className="w-4 h-4" /> Voltar para a home
          </Link>
        </div>
      </div>
    </div>
  );
}