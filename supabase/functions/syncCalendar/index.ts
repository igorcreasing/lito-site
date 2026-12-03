// Integração com Google Agenda/Drive do Base44 não existe mais: resposta neutra para não quebrar a tela.
import { serve } from '../_shared/base44.ts';
serve(() => Response.json({ imported: 0, pushed: 0, removed: 0, skipped: true }));
