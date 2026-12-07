const axios = require("axios");

async function sendSlackCallSummary(callData) {
  const webhookUrl = process.env.SLACK_WEBHOOK_URL;
  if (!webhookUrl) {
    console.warn("SLACK_WEBHOOK_URL not configured.");
    return;
  }

  const slackMessage = {
    text: "New AI Receptionist Call Logged - BrightPath Clinic",
    blocks: [
      {
        type: "header",
        text: {
          type: "plain_text",
          text: "New Patient Call Summary"
        }
      },
      {
        type: "section",
        text: {
          type: "mrkdwn",
          text:
            `*Patient Name:* ${callData.patientName}\n` +
            `*Phone:* ${callData.phoneNumber}\n` +
            `*Email:* ${callData.email}\n` +
            `*Service:* ${callData.service}\n` +
            `*Preferred Time:* ${callData.preferredTime}\n` +
            `*Status:* ${callData.appointmentStatus}\n` +
            `*Call Summary:* ${callData.summary}\n` +
            `*Drive Transcript:* ${callData.driveUrl}`
        }
      }
    ]
  };

  await axios.post(webhookUrl, slackMessage, { timeout: 8000 });
  console.log("Slack notification sent to #reception-alerts");
}

module.exports = { sendSlackCallSummary };