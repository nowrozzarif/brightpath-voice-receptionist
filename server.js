require("dotenv").config();
const express = require("express");
const { checkClinicAvailability } = require("./services/calendlyService");
const { saveCallLogToAirtable } = require("./services/airtableService");
const { uploadTranscriptToDrive, sendConfirmationEmail } = require("./services/googleWorkspaceService");
const { sendSlackCallSummary } = require("./services/slackService");

const app = express();
app.use(express.json({ limit: "2mb" }));

app.get("/health", (req, res) => {
  res.json({ status: "OK", service: "BrightPath AI Voice Receptionist Backend" });
});

app.post("/api/vapi/tools", async (req, res) => {
  try {
    const message = req.body.message || {};
    const toolCalls = message.toolCalls || message.toolWithToolCallList || [];
    const results = [];

    for (const item of toolCalls) {
      const toolCall = item.toolCall || item;
      const toolCallId = toolCall.id;
      const fnName = toolCall.function?.name;
      let args = toolCall.function?.arguments || {};

      if (typeof args === "string") {
        try {
          args = JSON.parse(args);
        } catch (e) {
          args = {};
        }
      }

      if (fnName === "check_clinic_availability") {
        console.log("Checking Calendly availability for:", args.preferred_day);
        const availability = await checkClinicAvailability(args.preferred_day);
        results.push({
          toolCallId: toolCallId,
          result: availability.voice_message
        });
      }
    }

    return res.json({ results });
  } catch (error) {
    console.error("Tool endpoint error:", error.message);
    return res.status(500).json({ error: "Tool execution failed" });
  }
});

app.post("/api/vapi/webhook", async (req, res) => {
  try {
    const incomingSecret = req.headers["x-vapi-secret"];
    if (process.env.VAPI_WEBHOOK_SECRET && incomingSecret && incomingSecret !== process.env.VAPI_WEBHOOK_SECRET) {
      return res.status(401).json({ error: "Unauthorized webhook request" });
    }

    const message = req.body.message || {};
    if (message.type !== "end-of-call-report") {
      return res.status(200).json({ status: "ignored_event", type: message.type });
    }

    console.log("Received end-of-call-report from Vapi. Running automation pipeline...");

    const analysis = message.analysis || {};
    const structured = analysis.structuredData || {};
    const customerPhone = message.call?.customer?.number || structured.phone_number || "Web Call";

    const callData = {
      patientName: (structured.patient_name || "Unknown Caller").trim(),
      phoneNumber: customerPhone,
      email: (structured.email || "").trim().toLowerCase(),
      service: structured.requested_service || "General Inquiry",
      preferredTime: structured.preferred_time || "Not Specified",
      appointmentStatus: structured.wants_appointment ? "Booking Link Sent" : "Inquiry Only",
      summary: analysis.summary || "No summary generated.",
      transcript: message.transcript || "No transcript available.",
      callDate: new Date().toLocaleString("en-CA", { timeZone: "America/Toronto" })
    };

    let driveUrl = "Drive Upload Failed";
    try {
      driveUrl = await uploadTranscriptToDrive(callData.patientName, callData.callDate, callData.transcript);
    } catch (err) {
      console.error("Drive Error:", err.message);
    }
    callData.driveUrl = driveUrl;

    try {
      await saveCallLogToAirtable(callData);
    } catch (err) {
      console.error("Airtable Error:", err.response?.data || err.message);
    }

    try {
      await sendConfirmationEmail(callData);
    } catch (err) {
      console.error("Gmail Error:", err.message);
    }

    try {
      await sendSlackCallSummary(callData);
    } catch (err) {
      console.error("Slack Error:", err.message);
    }

    return res.status(200).json({ status: "processed", patient: callData.patientName });
  } catch (error) {
    console.error("Webhook Error:", error.message);
    return res.status(500).json({ error: "Internal Server Error" });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`BrightPath Voice Backend running on port ${PORT}`);
});