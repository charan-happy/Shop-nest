from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
import os
import requests
from typing import Optional, List

app = FastAPI(title="Notification Service")

# Configuration
SLACK_WEBHOOK_URL = os.getenv("SLACK_WEBHOOK_URL", "")
TEAMS_WEBHOOK_URL = os.getenv("TEAMS_WEBHOOK_URL", "")


class SlackMessage(BaseModel):
    text: str
    channel: Optional[str] = None
    username: Optional[str] = "ShopNest Bot"
    icon_emoji: Optional[str] = ":robot:"


class TeamsMessage(BaseModel):
    title: str
    text: str
    severity: Optional[str] = "normal"  # critical, warning, info


class NotificationRequest(BaseModel):
    message: str
    title: Optional[str] = "ShopNest Alert"
    severity: Optional[str] = "info"
    channels: Optional[List[str]] = ["slack", "teams"]


@app.get("/health")
def health_check():
    return {"status": "ok"}


def send_slack_message(message: str, title: str = "ShopNest Alert"):
    if not SLACK_WEBHOOK_URL:
        return {"error": "Slack webhook not configured"}

    payload = {
        "text": f"*{title}*\n{message}",
        "username": "ShopNest Bot",
        "icon_emoji": ":warning:",
    }

    try:
        response = requests.post(SLACK_WEBHOOK_URL, json=payload, timeout=10)
        return {"status": "sent" if response.status_code == 200 else "failed"}
    except Exception as e:
        return {"error": str(e)}


def send_teams_message(title: str, message: str, severity: str = "info"):
    if not TEAMS_WEBHOOK_URL:
        return {"error": "Teams webhook not configured"}

    # Map severity to Teams card color
    color_map = {
        "critical": "FF0000",
        "warning": "FFA500",
        "info": "0078D7",
        "success": "00FF00",
    }

    payload = {
        "@type": "MessageCard",
        "@context": "http://schema.org/extensions",
        "themeColor": color_map.get(severity, "0078D7"),
        "summary": title,
        "sections": [
            {
                "activityTitle": title,
                "facts": [
                    {"name": "Message", "value": message},
                    {"name": "Severity", "value": severity.upper()},
                    {"name": "Time", "value": "UTC"},
                ],
                "markdown": True,
            }
        ],
    }

    try:
        response = requests.post(TEAMS_WEBHOOK_URL, json=payload, timeout=10)
        return {"status": "sent" if response.status_code == 200 else "failed"}
    except Exception as e:
        return {"error": str(e)}


@app.post("/notify")
def send_notification(request: NotificationRequest):
    results = {}

    if "slack" in request.channels:
        results["slack"] = send_slack_message(request.message, request.title)

    if "teams" in request.channels:
        results["teams"] = send_teams_message(
            request.title, request.message, request.severity
        )

    return {"results": results}


# CI/CD Pipeline Notifications
@app.post("/notify/deployment")
def notify_deployment(payload: dict):
    status = payload.get("status", "unknown")
    environment = payload.get("environment", "dev")
    version = payload.get("version", "unknown")
    deployed_by = payload.get("deployed_by", "unknown")

    status_emoji = {
        "success": ":white_check_mark:",
        "failed": ":x:",
        "started": ":hourglass:",
    }

    message = f"""
{status_emoji.get(status, ":question:")} *Deployment {status}*
Environment: {environment}
Version: {version}
Deployed by: {deployed_by}
    """

    send_slack_message(message, f"Deployment {status.upper()}")
    send_teams_message(
        f"Deployment {status}", message, "warning" if status == "failed" else "info"
    )

    return {"status": "notified"}


# Alert Notifications
@app.post("/notify/alert")
def notify_alert(payload: dict):
    alert_name = payload.get("alert_name", "Unknown Alert")
    message = payload.get("message", "")
    severity = payload.get("severity", "warning")

    title = f":rotating_light: {alert_name}"

    if severity == "critical":
        send_slack_message(f"{title}\n{message}\n_Immediate action required!_")
        send_teams_message(title, message, "critical")
    elif severity == "warning":
        send_slack_message(f"{title}\n{message}")
        send_teams_message(title, message, "warning")
    else:
        send_slack_message(f"{title}\n{message}")
        send_teams_message(title, message, "info")

    return {"status": "notified"}


# Incident Notifications
@app.post("/notify/incident")
def notify_incident(payload: dict):
    incident_id = payload.get("incident_id", "unknown")
    title = payload.get("title", "Unknown Incident")
    description = payload.get("description", "")
    severity = payload.get("severity", "high")

    message = f"""
:fire: *INCIDENT REPORTED*
ID: {incident_id}
Title: {title}
Description: {description}
Severity: {severity.upper()}
    """

    send_slack_message(message, f"INCIDENT: {title}")
    send_teams_message(f"INCIDENT: {title}", message, "critical")

    return {"status": "notified"}


if __name__ == "__main__":
    import uvicorn

    port = os.getenv("PORT", "8007")
    uvicorn.run(app, host="0.0.0.0", port=int(port))
