import { getLeads, deleteLead } from '@/lib/db';

export async function GET() {
  try {
    const leads = await getLeads();
    return Response.json({ leads });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to fetch leads';
    return Response.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const conversationId = searchParams.get('conversationId');

    if (!conversationId) {
      return Response.json({ error: 'conversationId required' }, { status: 400 });
    }

    const success = await deleteLead(conversationId);
    return Response.json({ success });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to delete lead';
    return Response.json({ error: message }, { status: 500 });
  }
}
