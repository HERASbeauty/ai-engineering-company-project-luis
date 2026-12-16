"""Field names, allowed values and validation rules from the TrackFlow BRIEFING
(docs/incidents-analysis/trackflow-BRIEFING.md)."""

REQUIRED_COLUMNS = (
    "incident_id",
    "date",
    "country",
    "customer_type",
    "tracking_number",
    "carrier",
    "category",
    "description",
    "status",
    "customer_email",
    "satisfaction_score",
)

COUNTRIES = ("US", "ES")
CUSTOMER_TYPES = ("B2B", "B2C")
CARRIERS_BY_COUNTRY = {
    "US": ("UPS", "FEDEX", "DHL_US"),
    "ES": ("MRW", "SEUR", "DHL_ES", "LOCAL_ES"),
}
CATEGORIES = (
    "LOST_PARCEL",
    "DELAYED_DELIVERY",
    "WRONG_ADDRESS",
    "RETURN_REQUEST",
    "DAMAGE",
)
STATUSES = ("OPEN", "CLOSED", "DISCARDED")
SCORE_MIN, SCORE_MAX = 1, 5
SCORE_LABELS = {
    1: "Very dissatisfied",
    2: "Dissatisfied",
    3: "Neutral",
    4: "Satisfied",
    5: "Very satisfied",
}

MIN_TRACKING_LENGTH = 8
MIN_DESCRIPTION_LENGTH = 5
INCIDENT_ID_PATTERN = r"^TRF-\d{6}$"
DATE_PATTERN = r"^\d{4}-\d{2}-\d{2}$"

# Rule id -> human-readable label. The order is the order used in every report.
INVALID_RULES = {
    "invalid_incident_id": "Invalid or missing incident ID",
    "invalid_date": "Invalid or missing date",
    "invalid_country": "Invalid or missing country",
    "invalid_customer_type": "Invalid or missing customer type",
    "invalid_tracking_number": "Invalid tracking number",
    "carrier_country_mismatch": "Carrier/country mismatch",
    "invalid_category": "Invalid or missing category",
    "invalid_description": "Missing or too short description",
    "invalid_status": "Invalid or missing status",
    "invalid_email": "Invalid or missing email",
    "closed_without_score": "Closed incident, no score",
    "score_out_of_range": "Satisfaction score out of range",
}
