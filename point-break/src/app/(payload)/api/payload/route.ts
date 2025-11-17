import payload from 'payload';
import { NextResponse } from 'next/server';

let initialized = false;

async function initPayload() {
  if (initialized) return;
  try {
    await (payload as any).init({
      secret: process.env.PAYLOAD_SECRET || 'dev-secret',
      mongoURL: undefined,
      express: false,
    } as any);
    initialized = true;
  } catch (err) {
    console.error('payload.init error:', err);
    throw err;
  }
}

export async function GET(req: Request) {
  try {
    await initPayload();
  } catch (err: any) {
    return NextResponse.json({ error: 'payload.init failed', detail: String(err?.message || err) }, { status: 500 });
  }

  const url = new URL(req.url);
  const collection = url.searchParams.get('collection');
  if (!collection) {
    return NextResponse.json({ docs: [] });
  }

  try {
    const result = await (payload as any).find({ collection: collection as any, depth: 0 });
    return NextResponse.json(result);
  } catch (err: any) {
    console.error('payload.find error:', err);
    return NextResponse.json({ error: String(err?.message || err) }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    await initPayload();
    const body = await req.json().catch(() => ({}));
    if (!body.collection || !body.data) return NextResponse.json({ error: 'missing collection or data' }, { status: 400 });

    // bruk any-cast for create også
    const created = await (payload as any).create({ collection: body.collection as any, data: body.data });
    return NextResponse.json(created);
  } catch (err: any) {
    console.error('payload POST error:', err);
    return NextResponse.json({ error: String(err?.message || err) }, { status: 500 });
  }
}