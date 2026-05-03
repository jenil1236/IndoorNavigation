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

export async function GET() {
  const data = await readFlights();
  return NextResponse.json(data);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const data = await readFlights();

  const newFlight = {
    ...body,
    id: `flight_${Date.now()}`,
  };

  data.flights.push(newFlight);
  await writeFlights(data);

  return NextResponse.json(newFlight, { status: 201 });
}
