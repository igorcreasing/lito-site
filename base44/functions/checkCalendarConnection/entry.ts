import { createClientFromRequest } from 'npm:@base44/sdk@0.8.44';

const CONNECTOR_ID = '6a9b1e37902e877e1bc39740';

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const me = await base44.auth.me();
    if (!me) return Response.json({ connected: false }, { status: 200 });
    await base44.asServiceRole.connectors.getCurrentAppUserConnection(CONNECTOR_ID);
    return Response.json({ connected: true });
  } catch (error) {
    return Response.json({ connected: false, error: error.message }, { status: 200 });
  }
}