import { NextResponse, type NextRequest } from "next/server";
import { productsById } from "@/lib/products";
import { isUuid, LOW_STOCK } from "@/lib/shared";

/** For the saved and recently seen watches. Only what those lists show, and no exact stock number. */
export async function GET(req: NextRequest) {
  const ids = (req.nextUrl.searchParams.get("ids") ?? "").split(",").filter(isUuid).slice(0, 50);
  const found = ids.length ? await productsById(ids) : [];
  return NextResponse.json(found.map(({ id, slug, name, category, movement, strap, dial_size, water_resistance, warranty, price, was, stock, images, colors, photo_colors, gift_box, rating, reviews }) =>
    ({ id, slug, name, category, movement, strap, dial_size, water_resistance, warranty, price, was, stock: Math.min(stock, LOW_STOCK + 1), images, colors, photo_colors, gift_box, rating, reviews })));
}
