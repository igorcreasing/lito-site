import React from 'react';
import { Link } from 'react-router-dom';
import { Compass, Zap, Pen, Layers, FileText, BarChart3, Flame, Gem, Users, Check, ArrowRight, Sparkles, Target, Brain } from 'lucide-react';
import Logo from '@/components/Logo';
import { useTheme } from '@/components/ThemeProvider';
import { Moon, Sun } from 'lucide-react';

function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  return (
    <button onClick={toggleTheme} className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-muted transition-colors" aria-label="Alternar tema">
      {theme === 'light' ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
    </button>
  );
}

const features = [
  { icon: Compass, title: 'Trilha personalizada', desc: 'Um caminho de estudos montado a partir do seu diagnóstico e das suas dificuldades reais.' },
  { icon: Brain, title: 'Diagnóstico inteligente', desc: 'Identificamos suas lacunas de conhecimento com questões adaptativas e construímos um plano sob medida.' },
  { icon: Zap, title: 'Questões no estilo ENEM', desc: 'Pratique por área, dificuldade ou com seus erros. Cada questão vem com explicação completa.' },
  { icon: Pen, title: 'Redação com correção por IA', desc: 'Escreva, receba uma análise por competência e melhore a cada versão.' },
  { icon: FileText, title: 'Simulados e provas antigas', desc: 'Treine sob pressão e acompanhe sua evolução com relatórios detalhados.' },
  { icon: BarChart3, title: 'Métricas que fazem sentido', desc: 'Veja onde você está, onde precisa chegar e o que fará diferença.' },
  { icon: Flame, title: 'Gamificação saudável', desc: 'Sequência, XP, conquistas e metas — para manter a constância sem culpa.' },
];

const steps = [
  { n: 1, title: 'Crie sua conta', desc: 'Em poucos segundos, gratuitamente.' },
  { n: 2, title: 'Faça o diagnóstico', desc: 'Descobrimos seu nível em cada matéria.' },
  { n: 3, title: 'Sua trilha é montada', desc: 'Receba um plano personalizado e comece a estudar.' },
  { n: 4, title: 'Estude e evolua', desc: 'Acompanhe seu progresso até o dia da prova.' },
];

const faqs = [
  { q: 'O Lito garante minha aprovação?', a: 'Não. Nenhuma plataforma garante aprovação. O que fazemos é dar a você um caminho claro, conteúdo organizado e métricas honestas para potencializar seu esforço.' },
  { q: 'Preciso pagar para começar?', a: 'Não. Você pode criar sua conta, fazer o diagnóstico e acessar a trilha inicial gratuitamente.' },
  { q: 'Funciona no celular?', a: 'Sim. A plataforma é responsiva e funcionou de ponta a ponta no celular, no tablet e no computador.' },
  { q: 'A correção de redação substitui um professor?', a: 'Não. A análise por IA é uma estimativa que orienta seus estudos, mas não substitui a correção humana profissional.' },
];

export default function Landing() {
  return (
    <div className="min-h-screen bg-background">
      {/* Nav */}
      <nav className="flex items-center justify-between px-4 md:px-8 lg:px-16 h-16 sticky top-0 z-30 bg-background/85 backdrop-blur-md border-b border-border">
        <Link to="/" className="flex items-center gap-2">
          <Logo variant="color" className="w-10 h-10 drop-shadow-sm" />
          <span className="font-heading font-extrabold text-lg">Lito</span>
        </Link>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link to="/login" className="px-4 py-2 font-bold text-sm rounded-xl hover:bg-muted transition-colors">Entrar</Link>
          <Link to="/register" className="px-4 py-2 font-bold text-sm rounded-xl bg-primary text-primary-foreground shadow-[0_3px_0_hsl(244_70%_52%)] active:translate-y-0.5 active:shadow-[0_1px_0_hsl(244_70%_52%)] transition-all">Criar conta</Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="px-4 md:px-8 lg:px-16 pt-16 pb-20 text-center max-w-5xl mx-auto">
        <div className="inline-flex items-center gap-2 bg-primary/10 text-primary px-4 py-1.5 rounded-full text-sm font-bold mb-6">
          <Sparkles className="w-4 h-4" /> Estude do seu jeito, no seu ritmo
        </div>
        <h1 className="font-heading text-4xl md:text-6xl font-extrabold leading-tight mb-6">
          Seu caminho personalizado<br className="hidden md:block" /> até o <span className="text-primary">ENEM</span>.
        </h1>
        <p className="text-lg md:text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
          Descubra suas dificuldades, siga uma trilha feita para você e acompanhe sua evolução até o dia da prova.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link to="/register" className="w-full sm:w-auto px-8 py-4 font-bold rounded-2xl bg-primary text-primary-foreground shadow-[0_4px_0_hsl(244_70%_52%)] active:translate-y-0.5 active:shadow-[0_2px_0_hsl(244_70%_52%)] transition-all flex items-center justify-center gap-2">
            Começar grátis <ArrowRight className="w-5 h-5" />
          </Link>
          <Link to="/login" className="w-full sm:w-auto px-8 py-4 font-bold rounded-2xl border-2 border-border hover:bg-muted transition-all">Já tenho conta</Link>
        </div>
      </section>

      {/* Stats band */}
      <section className="px-4 md:px-8 lg:px-16 py-12 bg-card border-y border-border">
        <div className="max-w-5xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
          {[['13+','Lições na trilha inicial'],['50+','Questões comentadas'],['5','Áreas do conhecimento'],['1','Corretor de redação por IA']].map(([v,l]) => (
            <div key={l}>
              <p className="text-3xl md:text-4xl font-extrabold text-primary">{v}</p>
              <p className="text-sm text-muted-foreground mt-1">{l}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="px-4 md:px-8 lg:px-16 py-20 max-w-6xl mx-auto">
        <h2 className="font-heading text-3xl md:text-4xl font-extrabold text-center mb-3">Tudo que você precisa, num só lugar</h2>
        <p className="text-muted-foreground text-center mb-12 max-w-2xl mx-auto">Um ambiente de estudo que organiza o caos e mantém você perto da sua meta.</p>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {features.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="p-6 rounded-2xl border-2 border-border bg-card hover:shadow-lg transition-all">
              <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center mb-4">
                <Icon className="w-6 h-6" />
              </div>
              <h3 className="font-bold mb-1.5">{title}</h3>
              <p className="text-sm text-muted-foreground">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="px-4 md:px-8 lg:px-16 py-20 bg-card border-y border-border">
        <div className="max-w-5xl mx-auto">
          <h2 className="font-heading text-3xl md:text-4xl font-extrabold text-center mb-12">Como funciona</h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {steps.map(({ n, title, desc }) => (
              <div key={n} className="text-center">
                <div className="w-14 h-14 rounded-2xl bg-primary text-primary-foreground flex items-center justify-center font-extrabold text-xl mx-auto mb-4">{n}</div>
                <h3 className="font-bold mb-1">{title}</h3>
                <p className="text-sm text-muted-foreground">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="px-4 md:px-8 lg:px-16 py-20 max-w-3xl mx-auto">
        <h2 className="font-heading text-3xl md:text-4xl font-extrabold text-center mb-12">Perguntas frequentes</h2>
        <div className="space-y-3">
          {faqs.map(({ q, a }) => (
            <details key={q} className="group p-5 rounded-2xl border-2 border-border bg-card">
              <summary className="font-bold cursor-pointer flex items-center justify-between">{q} <ChevronDownIcon /></summary>
              <p className="text-muted-foreground mt-3 text-sm leading-relaxed">{a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="px-4 md:px-8 lg:px-16 py-20 text-center">
        <div className="max-w-2xl mx-auto p-10 rounded-3xl bg-primary text-primary-foreground">
          <Target className="w-12 h-12 mx-auto mb-4" />
          <h2 className="font-heading text-3xl font-extrabold mb-3">Pronto para começar?</h2>
          <p className="mb-6 opacity-90">Crie sua conta gratuita e descubra qual é o seu próximo passo.</p>
          <Link to="/register" className="inline-flex items-center gap-2 px-8 py-4 font-bold rounded-2xl bg-primary-foreground text-primary shadow-lg hover:scale-105 transition-all">
            Criar conta grátis <ArrowRight className="w-5 h-5" />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="px-4 md:px-8 lg:px-16 py-10 border-t border-border text-center text-sm text-muted-foreground">
        <p className="font-heading font-extrabold text-foreground mb-2">Lito</p>
        <p>Plataforma de estudos. As notas estimadas fornecidas pela plataforma não são oficiais e podem conter variações.</p>
        <p className="mt-3">© {new Date().getFullYear()} Lito · Termos de uso · Política de privacidade</p>
      </footer>
    </div>
  );
}

function ChevronDownIcon() {
  return <span className="ml-2 transition-transform group-open:rotate-180">▾</span>;
}