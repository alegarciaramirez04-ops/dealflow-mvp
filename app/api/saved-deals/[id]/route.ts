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

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { user, error } = await getUserFromRequest(request);

  if (!user) {
    return NextResponse.json({ error }, { status: 401 });
  }

  const { id } = await context.params;
  const supabase = createAdminSupabaseClient();
  const { error: dbError } = await supabase
    .from("saved_deals")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (dbError) {
    return NextResponse.json({ error: dbError.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
