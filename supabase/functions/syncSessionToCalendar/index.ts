// Integração com Google Agenda/Drive do Base44 não existe mais: resposta neutra para não quebrar a tela.
import { serve } from '../_shared/base44.ts';
serve(() => Response.json({ success: true, skipped: true }));
