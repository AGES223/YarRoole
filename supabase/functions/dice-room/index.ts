const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const allowedProcedures = new Set([
  "create_room",
  "join_room",
  "get_room",
  "roll_room",
]);

function jsonResponse(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function isRpcPayload(value: unknown): value is { fn?: unknown; body?: unknown } {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }
  if (request.method !== "POST") {
    return jsonResponse({ message: "Method not allowed" }, 405);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const publishableKey =
    Deno.env.get("SUPABASE_PUBLISHABLE_KEY") ??
    Deno.env.get("SUPABASE_ANON_KEY");
  if (!supabaseUrl || !publishableKey) {
    return jsonResponse({ message: "Supabase server configuration is missing" }, 500);
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return jsonResponse({ message: "Request body must be valid JSON" }, 400);
  }

  if (!isRpcPayload(payload)) {
    return jsonResponse({ message: "Invalid RPC request" }, 400);
  }
  const { fn, body } = payload;
  if (
    typeof fn !== "string" ||
    !allowedProcedures.has(fn) ||
    body === null ||
    typeof body !== "object" ||
    Array.isArray(body)
  ) {
    return jsonResponse({ message: "Invalid RPC request" }, 400);
  }

  const rpcUrl = new URL(
    `/rest/v1/rpc/${fn}`,
    supabaseUrl.endsWith("/") ? supabaseUrl : `${supabaseUrl}/`,
  );
  try {
    const upstream = await fetch(rpcUrl, {
      method: "POST",
      headers: {
        apikey: publishableKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    return new Response(await upstream.text(), {
      status: upstream.status,
      headers: {
        ...corsHeaders,
        "Content-Type": upstream.headers.get("Content-Type") ?? "application/json",
      },
    });
  } catch (error) {
    console.error(`Supabase RPC request failed for ${fn}`, error);
    return jsonResponse({ message: "Supabase RPC request failed" }, 502);
  }
});
