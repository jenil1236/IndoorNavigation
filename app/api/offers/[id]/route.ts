import { NextRequest, NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";

const DATA_PATH = path.join(process.cwd(), "data", "offers.json");

async function readOffers() {
  const raw = await fs.readFile(DATA_PATH, "utf-8");
  return JSON.parse(raw) as { offers: any[] };
}

async function writeOffers(data: { offers: any[] }) {
  await fs.writeFile(DATA_PATH, JSON.stringify(data, null, 2), "utf-8");
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const data = await readOffers();
  const offer = data.offers.find((o) => o.id === id);
  if (!offer) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(offer);
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json();
  const data = await readOffers();

  const idx = data.offers.findIndex((o) => o.id === id);
  if (idx === -1) return NextResponse.json({ error: "Not found" }, { status: 404 });

  data.offers[idx] = { ...data.offers[idx], ...body, id };
  await writeOffers(data);

  return NextResponse.json(data.offers[idx]);
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const data = await readOffers();

  const idx = data.offers.findIndex((o) => o.id === id);
  if (idx === -1) return NextResponse.json({ error: "Not found" }, { status: 404 });

  data.offers.splice(idx, 1);
  await writeOffers(data);

  return NextResponse.json({ success: true });
}
