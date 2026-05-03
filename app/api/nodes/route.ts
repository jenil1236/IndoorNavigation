import { NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";

const DATA_PATH = path.join(process.cwd(), "data", "seed.json");

export async function GET() {
  const raw = await fs.readFile(DATA_PATH, "utf-8");
  const data = JSON.parse(raw);

  // Return only POI nodes (shops, restaurants, etc.) — skip junctions and connectors
  const poiNodes = (data.nodes as any[]).filter(
    (n) => n.role === "poi" && n.name
  );

  return NextResponse.json({ nodes: poiNodes });
}
