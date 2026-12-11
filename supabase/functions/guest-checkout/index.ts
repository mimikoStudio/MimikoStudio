import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, x-client-info, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type JsonRecord = Record<string, unknown>;

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function jsonResponse(body: JsonRecord, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function text(value: unknown, maximumLength: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 && trimmed.length <= maximumLength ? trimmed : null;
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (request.method !== "POST") {
    return jsonResponse({ error: "Method not allowed." }, 405);
  }

  const projectUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!projectUrl || !serviceRoleKey) {
    console.error("Guest checkout is missing required Supabase function environment variables.");
    return jsonResponse({ error: "Checkout is temporarily unavailable." }, 500);
  }

  const apiKey = request.headers.get("apikey");
  if (!apiKey || apiKey === serviceRoleKey) {
    return jsonResponse({ error: "Invalid checkout request." }, 401);
  }

  const authorization = request.headers.get("Authorization")?.trim() || "";
  let customerId: string | null = null;
  if (authorization && authorization !== `Bearer ${apiKey}`) {
    const authClient = createClient(projectUrl, apiKey, {
      global: { headers: { Authorization: authorization } },
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { data, error } = await authClient.auth.getUser();
    if (error || !data.user) {
      return jsonResponse({ error: "Your sign-in has expired. Sign in again or continue as a guest." }, 401);
    }
    customerId = data.user.id;
  }

  const rawBody = await request.text();
  if (rawBody.length > 32_000) {
    return jsonResponse({ error: "The checkout request is too large." }, 413);
  }

  let body: unknown;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return jsonResponse({ error: "Checkout request must contain valid JSON." }, 400);
  }
  if (!isRecord(body) || !isRecord(body.customer) || !Array.isArray(body.items)) {
    return jsonResponse({ error: "Checkout details are incomplete." }, 400);
  }

  const idempotencyKey = text(body.idempotency_key, 36);
  const name = text(body.customer.name, 120);
  const email = text(body.customer.email, 254);
  const phone = text(body.customer.phone, 32);
  const shippingAddress = text(body.customer.shipping_address, 1000);
  if (!idempotencyKey || !uuidPattern.test(idempotencyKey)) {
    return jsonResponse({ error: "Checkout request is missing a valid request ID." }, 400);
  }
  if (!name || !email || !emailPattern.test(email) || !phone || phone.length < 7 || !shippingAddress) {
    return jsonResponse({ error: "Enter a valid name, email, phone number, and shipping address." }, 400);
  }
  if (body.items.length < 1 || body.items.length > 50) {
    return jsonResponse({ error: "Your cart must contain between 1 and 50 items." }, 400);
  }

  const items: Array<{
    product_id: string;
    quantity: number;
    selected_options: { size: string; color: string };
  }> = [];
  for (const value of body.items) {
    if (!isRecord(value) || typeof value.product_id !== "string" || !uuidPattern.test(value.product_id)) {
      return jsonResponse({ error: "Your cart contains an invalid product." }, 400);
    }
    if (typeof value.quantity !== "number" || !Number.isInteger(value.quantity) || value.quantity < 1 || value.quantity > 50) {
      return jsonResponse({ error: "Your cart contains an invalid quantity." }, 400);
    }
    const options = value.selected_options === undefined ? {} : value.selected_options;
    if (!isRecord(options)) {
      return jsonResponse({ error: "Product options are invalid." }, 400);
    }
    const size = options.size === undefined ? "" : text(options.size, 80);
    const color = options.color === undefined ? "" : text(options.color, 80);
    if (size === null || color === null) {
      return jsonResponse({ error: "Product options are too long." }, 400);
    }
    items.push({
      product_id: value.product_id,
      quantity: value.quantity,
      selected_options: { size, color },
    });
  }

  const adminClient = createClient(projectUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data, error } = await adminClient.rpc("create_guest_order", {
    p_customer_name: name,
    p_customer_email: email,
    p_customer_phone: phone,
    p_shipping_address: shippingAddress,
    p_items: items,
    p_idempotency_key: idempotencyKey,
    p_customer_id: customerId,
  });

  if (error) {
    console.error("Guest checkout database operation failed.", {
      code: error.code,
      message: error.message,
    });
    if (error.code === "P0001") {
      return jsonResponse({ error: error.message }, 409);
    }
    return jsonResponse({ error: "We couldn't place your order. Please try again." }, 500);
  }

  const order = Array.isArray(data) ? data[0] : data;
  if (!order || typeof order.order_number !== "string" || !Number.isFinite(Number(order.total_amount))) {
    console.error("Guest checkout database operation returned an invalid order confirmation.");
    return jsonResponse({ error: "We couldn't confirm your order. Please contact the studio before retrying." }, 500);
  }

  return jsonResponse({
    order_id: order.order_id,
    order_number: order.order_number,
    subtotal: Number(order.subtotal),
    shipping_fee: Number(order.shipping_fee),
    total_amount: Number(order.total_amount),
  });
});
