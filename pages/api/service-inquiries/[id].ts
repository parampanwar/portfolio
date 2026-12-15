import type { NextApiRequest, NextApiResponse } from "next";
import { ObjectId } from "mongodb";
import { connectToDatabase } from "@/lib/mongodb";
import { verifyAdminToken } from "@/lib/serviceApiHelpers";

const VALID_STATUSES = ["new", "contacted", "proposal_sent", "won", "archived"] as const;

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (!verifyAdminToken(req)) {
    return res.status(401).json({ message: "Unauthorized. Admin privileges required." });
  }

  const { id } = req.query;
  if (!id || typeof id !== "string" || !ObjectId.isValid(id)) {
    return res.status(400).json({ message: "Invalid or missing inquiry ID" });
  }

  const { db } = await connectToDatabase();
  const collection = db.collection("service_inquiries");
  const objectId = new ObjectId(id);

  if (req.method === "PATCH") {
    try {
      const updates: Record<string, unknown> = { updatedAt: new Date() };

      if (req.body?.status !== undefined) {
        if (!VALID_STATUSES.includes(req.body.status)) {
          return res.status(400).json({ message: "Invalid status value" });
        }
        updates.status = req.body.status;
      }

      if (req.body?.notes !== undefined) {
        updates.notes = req.body.notes ? String(req.body.notes).trim() : null;
      }

      const result = await collection.findOneAndUpdate(
        { _id: objectId },
        { $set: updates },
        { returnDocument: "after" }
      );

      if (!result) {
        return res.status(404).json({ message: "Service inquiry not found" });
      }

      return res.status(200).json({
        id: result._id.toString(),
        name: result.name,
        email: result.email,
        company: result.company || null,
        serviceId: result.serviceId,
        serviceTitle: result.serviceTitle,
        budget: result.budget,
        timeline: result.timeline,
        currentStack: result.currentStack || null,
        details: result.details,
        status: result.status,
        notes: result.notes || null,
        createdAt: result.createdAt,
        updatedAt: result.updatedAt,
      });
    } catch (error) {
      console.error("Failed to update service inquiry:", error);
      return res.status(500).json({ message: "Failed to update service inquiry" });
    }
  }

  if (req.method === "DELETE") {
    try {
      const result = await collection.deleteOne({ _id: objectId });
      if (result.deletedCount === 0) {
        return res.status(404).json({ message: "Service inquiry not found" });
      }
      return res.status(200).json({ message: "Service inquiry deleted" });
    } catch (error) {
      console.error("Failed to delete service inquiry:", error);
      return res.status(500).json({ message: "Failed to delete service inquiry" });
    }
  }

  res.setHeader("Allow", ["PATCH", "DELETE"]);
  return res.status(405).json({ message: `Method ${req.method} Not Allowed` });
}
