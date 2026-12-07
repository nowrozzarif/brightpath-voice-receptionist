const axios = require("axios");

async function saveCallLogToAirtable(callData) {
  const baseId = process.env.AIRTABLE_BASE_ID;
  const tableName = process.env.AIRTABLE_TABLE_NAME || "Call_Logs";
  const token = process.env.AIRTABLE_API_TOKEN;
  const url = `https://api.airtable.com/v0/${baseId}/${encodeURIComponent(tableName)}`;

  const payload = {
    fields: {
      patient_name: callData.patientName,
      phone_number: callData.phoneNumber,
      email: callData.email,
      requested_service: callData.service,
      preferred_time: callData.preferredTime,
      appointment_status: callData.appointmentStatus,
      call_summary: callData.summary,
      transcript_drive_url: callData.driveUrl,
      call_date: callData.callDate
    }
  };

  const response = await axios.post(url, payload, {
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json"
    },
    timeout: 10000
  });

  console.log("Airtable Record Created ID:", response.data.id);
  return response.data;
}

module.exports = { saveCallLogToAirtable };