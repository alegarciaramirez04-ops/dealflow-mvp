import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const apiKey = process.env.RENTCAST_API_KEY;

  if (!apiKey) {
    return NextResponse.json(
      { error: "Missing RENTCAST_API_KEY on the server." },
      { status: 500 }
    );
  }

  const body = await request.json().catch(() => ({}));
  const city = String(body.city || "").trim();
  const state = String(body.state || "").trim().toUpperCase();
  const maxPrice = Number(body.maxPrice || 0);
  const minBeds = Number(body.minBeds || 0);

  if (!city || !state) {
    return NextResponse.json(
      { error: "City and state are required." },
      { status: 400 }
    );
  }

  const params = new URLSearchParams({
    city,
    state,
    status: "Active",
    limit: "12"
  });

  if (maxPrice > 0) {
    params.set("price", `0:${maxPrice}`);
  }

  if (minBeds > 0) {
    params.set("bedrooms", `${minBeds}:`);
  }

  const response = await fetch(`https://api.rentcast.io/v1/listings/sale?${params.toString()}`, {
    headers: {
      Accept: "application/json",
      "X-Api-Key": apiKey
    },
    next: {
      revalidate: 300
    }
  });

  if (!response.ok) {
    const errorText = await response.text();

    return NextResponse.json(
      { error: `RentCast returned ${response.status}.`, details: errorText },
      { status: response.status }
    );
  }

  const data = await response.json();

  return NextResponse.json({ listings: Array.isArray(data) ? data : [] });
}
