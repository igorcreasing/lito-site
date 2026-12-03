import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const { essayContent, themeTitle } = body;

    if (!essayContent) return Response.json({ error: 'Conteúdo da redação é obrigatório' }, { status: 400 });
    if (essayContent.length < 100) return Response.json({ error: 'Redação muito curta para análise (mínimo recomendado: ~20 linhas)' }, { status: 400 });
    if (essayContent.length > 12000) return Response.json({ error: 'Redação muito longa' }, { status: 400 });

    const prompt = `Você é um corretor especialista em redações dissertativo-argumentativas no estilo do ENEM. Analise a redação abaixo escrita sobre o tema "${themeTitle || 'não informado'}".

Avalie cuidadosamente as 5 competências do ENEM:
C1 - Domínio da norma-padrão da escrita formal (ortografia, gramática, coesão, coerência): 0 a 200 pontos.
C2 - Compreensão da proposta e estrutura dissertativo-argumentativa: 0 a 200 pontos.
C3 - Seleção, relação, organização e interpretação de informações (argumentação e repertório): 0 a 200 pontos.
C4 - Repertório sociocultural produtivo (uso legítimo e problematizado de obras, documentos, dados): 0 a 200 pontos.
C5 - Proposta de intervenção com agente, ação, meio, finalidade e detalhamento: 0 a 200 pontos.

Redação:
"""
${essayContent}
"""

Para cada competência, forneça: nome da competência, score (0-200) e um comentário específico (1-2 frases, sem reescrever o texto).
Identifique os principais problemas encontrados (coletando trechos curtos exatamente como aparecem na redação), explicando cada problema e sugerindo uma melhoria respeitosa (não reescreva toda a redação — ensine, não substitua).
Aponte também os pontos fortes.
Deixe um feedback geral encorajador e oriente os próximos passos.
IMPORTANTE: a nota é uma ESTIMATIVA não oficial e pode conter erros; deixe isso implícito no tom, sem prometer oficialidade.

Responda APENAS em JSON conforme o esquema solicitado, em português brasileiro.`;

    const result = await base44.asServiceRole.integrations.Core.InvokeLLM({
      prompt,
      response_json_schema: {
        type: "object",
        properties: {
          competency_scores: {
            type: "array",
            items: {
              type: "object",
              properties: {
                competency: { type: "string" },
                label: { type: "string" },
                score: { type: "number" },
                color: { type: "string" },
                comment: { type: "string" }
              }
            }
          },
          total_estimate: { type: "number" },
          strengths: { type: "array", "items": { type: "string" } },
          issues: {
            type: "array",
            items: {
              type: "object",
              properties: {
                type: { type: "string" },
                excerpt: { type: "string" },
                problem: { type: "string" },
                suggestion: { type: "string" }
              }
            }
          },
          general_feedback: { type: "string" }
        }
      }
    });

    return Response.json(result);
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}