const { google } = require("googleapis");
const { Readable } = require("stream");
const nodemailer = require("nodemailer");
const path = require("path");
const fs = require("fs");

async function uploadTranscriptToDrive(patientName, callDate, transcriptText) {
  const credPath = path.join(__dirname, "..", "google-credentials.json");
  if (!fs.existsSync(credPath)) {
    console.warn("google-credentials.json not found. Skipping Drive upload.");
    return "Not Uploaded (Missing Credentials)";
  }

  const auth = new google.auth.GoogleAuth({
    keyFile: credPath,
    scopes: ["https://www.googleapis.com/auth/drive.file"]
  });

  const drive = google.drive({ version: "v3", auth });
  const safeName = (patientName || "Unknown_Caller").replace(/[^a-zA-Z0-9]/g, "_");
  const fileName = `Call_Transcript_${safeName}_${Date.now()}.txt`;

  const fileMetadata = {
    name: fileName,
    parents: [process.env.GOOGLE_DRIVE_FOLDER_ID]
  };

  const media = {
    mimeType: "text/plain",
    body: Readable.from([
      `BrightPath Chiropractic & Physiotherapy Clinic - Call Transcript\n` +
      `Patient: ${patientName}\nDate: ${callDate}\n` +
      `--------------------------------------------------\n\n` +
      `${transcriptText || "No transcript available."}`
    ])
  };

  const response = await drive.files.create({
    resource: fileMetadata,
    media: media,
    fields: "id, webViewLink"
  });

  console.log("Transcript uploaded to Google Drive:", response.data.webViewLink);
  return response.data.webViewLink;
}

async function sendConfirmationEmail(callData) {
  if (!callData.email || !callData.email.includes("@")) {
    console.log("No valid patient email provided. Skipping confirmation email.");
    return false;
  }

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.GMAIL_USER,
      pass: process.env.GMAIL_APP_PASSWORD
    }
  });

  const mailOptions = {
    from: `"BrightPath Clinic Reception" <${process.env.GMAIL_USER}>`,
    to: callData.email,
    subject: "Appointment Confirmation & Intake Form - BrightPath Clinic",
    text: `Hi ${callData.patientName},

Thank you for calling BrightPath Chiropractic & Physiotherapy Clinic in Toronto!

Here are the details from your call with Emma:
* Requested Service: ${callData.service}
* Preferred Time: ${callData.preferredTime}
* Clinic Address: 450 Bay Street, Suite 302, Toronto, ON

NEXT STEPS:
* Confirm or reschedule your exact appointment slot via Calendly:
  ${process.env.CALENDLY_BOOKING_URL}
* Please complete our Patient Intake Form before your visit:
  ${process.env.CLINIC_INTAKE_FORM_URL}

If you need to make any changes, reply to this email or call us anytime.

Warm regards,
Dr. Marcus Vance & Team
BrightPath Chiropractic & Physiotherapy Clinic`
  };

  await transporter.sendMail(mailOptions);
  console.log("Confirmation email sent to:", callData.email);
  return true;
}

module.exports = { uploadTranscriptToDrive, sendConfirmationEmail };