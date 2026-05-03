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

export async function GET() {
  const data = await readOffers();
  return NextResponse.json(data);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const data = await readOffers();

  const newOffer = {
    ...body,
    id: `offer_${Date.now()}`,
  };

  data.offers.push(newOffer);
  await writeOffers(data);

  return NextResponse.json(newOffer, { status: 201 });
}
