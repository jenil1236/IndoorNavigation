import { NextRequest, NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";

const DATA_PATH = path.join(process.cwd(), "data", "flights.json");

async function readFlights() {
  const raw = await fs.readFile(DATA_PATH, "utf-8");
  return JSON.parse(raw) as { flights: any[] };
}

async function writeFlights(data: { flights: any[] }) {
  await fs.writeFile(DATA_PATH, JSON.stringify(data, null, 2), "utf-8");
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const data = await readFlights();
  const flight = data.flights.find((f) => f.id === id);
  if (!flight) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(flight);
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json();
  const data = await readFlights();

  const idx = data.flights.findIndex((f) => f.id === id);
  if (idx === -1) return NextResponse.json({ error: "Not found" }, { status: 404 });

  data.flights[idx] = { ...data.flights[idx], ...body, id };
  await writeFlights(data);

  return NextResponse.json(data.flights[idx]);
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const data = await readFlights();

  const idx = data.flights.findIndex((f) => f.id === id);
  if (idx === -1) return NextResponse.json({ error: "Not found" }, { status: 404 });

  data.flights.splice(idx, 1);
  await writeFlights(data);

  return NextResponse.json({ success: true });
}
