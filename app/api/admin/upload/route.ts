import { NextResponse, type NextRequest } from "next/server";
import { can } from "@/lib/access";
import { currentUser } from "@/lib/auth";
import { imageType, saveImage } from "@/lib/storage";

const MAX = 4 * 1024 * 1024; // the browser shrinks photos first, so real uploads are far smaller
export async function POST(req: NextRequest) {
  const user = await currentUser();
  if (!user || !can(user, "watches_edit")) return NextResponse.json({ error: "Please log in again." }, { status: 401 });
  if (Number(req.headers.get("content-length") ?? 0) > MAX) return NextResponse.json({ error: "This photo is too large." }, { status: 413 });
  const bytes = Buffer.from(await req.arrayBuffer());
  const type = imageType(bytes);
  if (bytes.length > MAX || !type) return NextResponse.json({ error: "Only JPG, PNG or WebP photos can be used." }, { status: 400 });
  try {
    return NextResponse.json({ url: await saveImage(bytes, type) });
  } catch (e) {
    console.error("Photo upload failed", e);
    return NextResponse.json({ error: "The photo could not be saved. Please try again." }, { status: 500 });
  }
}
