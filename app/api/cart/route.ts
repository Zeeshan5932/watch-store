import { NextResponse, type NextRequest } from "next/server";
import { query } from "@/lib/db";
import { getSettings } from "@/lib/products";
import { isUuid } from "@/lib/shared";

export async function GET(req: NextRequest) {
  const ids = (req.nextUrl.searchParams.get("ids") ?? "").split(",").filter(isUuid).slice(0, 50);
  const [products, s] = await Promise.all([
    query("select id, slug, name, price, stock, colors, images, photo_colors from products where active and id = any($1::uuid[])", [ids]),
    getSettings(),
  ]);
  return NextResponse.json({ products, settings: { delivery_fee: s.delivery_fee, free_delivery_over: s.free_delivery_over } });
}
