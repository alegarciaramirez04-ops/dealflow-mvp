import { NextResponse } from "next/server";

import { createAdminSupabaseClient } from "@/lib/supabase";

async function getUserFromRequest(request: Request) {
  const token = request.headers.get("authorization")?.replace("Bearer ", "").trim();

  if (!token) {
    return { user: null, error: "Missing auth token." };
  }

  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase.auth.getUser(token);

  if (error || !data.user) {
    return { user: null, error: "Invalid auth token." };
  }

  return { user: data.user, error: null };
}

export async function GET(request: Request) {
  const { user, error } = await getUserFromRequest(request);

  if (!user) {
    return NextResponse.json({ error }, { status: 401 });
  }

  const supabase = createAdminSupabaseClient();
  const { data, error: dbError } = await supabase
    .from("saved_deals")
    .select("id, name, address, deal_data, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (dbError) {
    return NextResponse.json({ error: dbError.message }, { status: 500 });
  }

  return NextResponse.json({ deals: data || [] });
}

export async function POST(request: Request) {
  const { user, error } = await getUserFromRequest(request);

  if (!user) {
    return NextResponse.json({ error }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const deal = body.deal;

  if (!deal || typeof deal !== "object") {
    return NextResponse.json({ error: "A deal object is required." }, { status: 400 });
  }

  const supabase = createAdminSupabaseClient();
  const { data, error: dbError } = await supabase
    .from("saved_deals")
    .insert({
      user_id: user.id,
      name: deal.propertyName || "Untitled Deal",
      address: deal.address || null,
      deal_data: deal
    })
    .select("id, name, address, deal_data, created_at")
    .single();

  if (dbError) {
    return NextResponse.json({ error: dbError.message }, { status: 500 });
  }

  return NextResponse.json({ deal: data }, { status: 201 });
}
