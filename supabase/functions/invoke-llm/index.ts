import { serve, createClientFromRequest } from '../_shared/base44.ts';
serve(async (req) => {
  const b = createClientFromRequest(req); await b.auth.me();
  const p = await req.json();
  return Response.json(await b.asServiceRole.integrations.Core.InvokeLLM(p));
});
