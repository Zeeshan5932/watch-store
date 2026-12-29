import { NextResponse, type NextRequest } from "next/server";
import { productsById } from "@/lib/products";
import { isUuid } from "@/lib/shared";

export async function GET(req: NextRequest) {
  const ids = (req.nextUrl.searchParams.get("ids") ?? "").split(",").filter(isUuid).slice(0, 50);
  return NextResponse.json(ids.length ? await productsById(ids) : []);
}
