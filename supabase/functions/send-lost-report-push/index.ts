import { createClient } from 'npm:@supabase/supabase-js@2';

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';
const CHANNEL_ID = 'lost-reports';
const BATCH_SIZE = 100;

type ReportRecord = {
  id: string;
  type?: string;
  title?: string | null;
  location_name?: string | null;
  author_id?: string | null;
};

type WebhookPayload = {
  type?: string;
  table?: string;
  record?: ReportRecord;
};

type PushTokenRow = {
  token: string;
  user_id: string;
};

const supabase = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
);

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  const webhookSecret = Deno.env.get('WEBHOOK_SECRET');
  if (webhookSecret && req.headers.get('x-webhook-secret') !== webhookSecret) {
    return json({ error: 'Unauthorized' }, 401);
  }

  let payload: WebhookPayload;
  try {
    payload = await req.json();
  } catch {
    return json({ error: 'Invalid JSON' }, 400);
  }

  const record = payload?.record;
  const isLostReportInsert =
    payload?.type === 'INSERT' &&
    payload?.table === 'reports' &&
    record?.type === 'lost';

  if (!isLostReportInsert || !record?.id) {
    return json({ skipped: true });
  }

  let query = supabase
    .from('push_tokens')
    .select('token, user_id, users!inner(push_enabled, new_lost_report_enabled)')
    .eq('users.push_enabled', true)
    .eq('users.new_lost_report_enabled', true);

  if (record.author_id) {
    query = query.neq('user_id', record.author_id);
  }

  const { data: tokens, error } = await query;
  if (error) return json({ error: error.message }, 500);
  if (!tokens?.length) return json({ sent: 0 });

  const body = `${record.title || 'Barang'} dilaporkan hilang di ${
    record.location_name || 'area kampus'
  }. Buka laporan untuk melihat detail dan ciri barangnya.`;

  const messages = (tokens as PushTokenRow[]).map((row) => ({
    to: row.token,
    title: 'Laporan barang hilang baru',
    body,
    data: { reportId: record.id },
    priority: 'high',
    sound: 'default',
    channelId: CHANNEL_ID,
  }));

  let sent = 0;
  const invalidTokens: string[] = [];

  for (let index = 0; index < messages.length; index += BATCH_SIZE) {
    const batch = messages.slice(index, index + BATCH_SIZE);

    const response = await fetch(EXPO_PUSH_URL, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(batch),
    });

    if (!response.ok) continue;

    const result = await response.json();
    const tickets = Array.isArray(result?.data) ? result.data : [result?.data];

    tickets.forEach((ticket, ticketIndex) => {
      if (ticket?.status === 'ok') {
        sent += 1;
      }
      if (ticket?.status === 'error' && ticket?.details?.error === 'DeviceNotRegistered') {
        const token = batch[ticketIndex]?.to;
        if (token) invalidTokens.push(token);
      }
    });
  }

  if (invalidTokens.length > 0) {
    await supabase.from('push_tokens').delete().in('token', invalidTokens);
  }

  return json({ sent, removed: invalidTokens.length });
});
