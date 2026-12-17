import { db } from "@/db";

import { sql } from "drizzle-orm";



export const dynamic = "force-dynamic";



export async function GET() {

  // If no database configured, still return healthy (slideshow doesn't need DB)

  if (!db) {

    return Response.json({ ok: true, db: false, message: "No DATABASE_URL — running without database" });

  }



  try {

    await db.execute(sql`select 1`);

    return Response.json({ ok: true, db: true });

  } catch {

    return Response.json({ ok: false, db: true }, { status: 500 });

  }

}
