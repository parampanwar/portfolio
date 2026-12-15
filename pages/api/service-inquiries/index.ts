import type { NextApiRequest, NextApiResponse } from "next";
import { connectToDatabase } from "@/lib/mongodb";
import { verifyAdminToken } from "@/lib/serviceApiHelpers";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (!verifyAdminToken(req)) {
    return res.status(401).json({ message: "Unauthorized. Admin privileges required." });
  }

  if (req.method !== "GET") {
    res.setHeader("Allow", ["GET"]);
    return res.status(405).json({ message: `Method ${req.method} Not Allowed` });
  }

  try {
    const { db } = await connectToDatabase();
    const { status, search } = req.query;
    const query: Record<string, unknown> = {};

    if (status && typeof status === "string" && status !== "all") {
      query.status = status;
    }

    if (search && typeof search === "string" && search.trim() !== "") {
      query.$or = [
        { name: { $regex: search.trim(), $options: "i" } },
        { email: { $regex: search.trim(), $options: "i" } },
        { company: { $regex: search.trim(), $options: "i" } },
        { serviceTitle: { $regex: search.trim(), $options: "i" } },
        { details: { $regex: search.trim(), $options: "i" } },
      ];
    }

    const docs = await db
      .collection("service_inquiries")
      .find(query)
      .sort({ createdAt: -1 })
      .toArray();

    const inquiries = docs.map((doc) => ({
      id: doc._id.toString(),
      name: doc.name,
      email: doc.email,
      company: doc.company || null,
      serviceId: doc.serviceId,
      serviceTitle: doc.serviceTitle,
      budget: doc.budget,
      timeline: doc.timeline,
      currentStack: doc.currentStack || null,
      details: doc.details,
      status: doc.status || "new",
      notes: doc.notes || null,
      createdAt: doc.createdAt || new Date().toISOString(),
      updatedAt: doc.updatedAt || new Date().toISOString(),
    }));

    return res.status(200).json(inquiries);
  } catch (error) {
    console.error("Failed to fetch service inquiries:", error);
    return res.status(500).json({ message: "Failed to fetch service inquiries" });
  }
}
