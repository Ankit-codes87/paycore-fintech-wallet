"""
main.py — PayCore Fraud Detection & Analytics Microservice (v2)

Endpoints:
  POST /analyze                    — Hybrid ML + rule risk assessment
  GET  /analytics/summary          — Aggregate stats across all analyzed txns
  GET  /analytics/flagged          — Recent FLAG / REJECT transactions
  GET  /analytics/risk-distribution— Bucketed score breakdown
  GET  /analytics/top-risky-users  — Users ranked by avg risk score
  GET  /health                     — Liveness probe
"""

from datetime import datetime, timezone

from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware

from analytics import analytics
from auth import verify_jwt
from ml_model import fraud_model
from models import TransactionPayload
from rules import analyze_transaction_risk

app = FastAPI(
    title="PayCore Fraud & Analytics Engine",
    version="2.0.0",
    description=(
        "Real-time fraud detection combining rule-based scoring with an "
        "IsolationForest ML anomaly detector, plus live transaction analytics."
    ),
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Health ────────────────────────────────────────────────────────────────────

@app.get("/health", tags=["System"])
async def health():
    return {
        "status": "ok",
        "service": "PayCore Fraud & Analytics Engine",
        "version": "2.0.0",
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


# ── Core Analysis ─────────────────────────────────────────────────────────────

@app.post("/analyze", tags=["Fraud Detection"])
async def analyze_transaction(
    payload: TransactionPayload,
    user: dict = Depends(verify_jwt),
):
    """
    Hybrid fraud analysis pipeline:

    1. Rule-based scoring (deterministic, fast, explainable)
    2. ML anomaly scoring via IsolationForest
    3. Weighted combination  →  combined_score = 0.55 * rule + 0.45 * ml
    4. ML anomaly can escalate an APPROVE → FLAG
    5. High combined score escalates FLAG  → REJECT
    6. Result recorded in analytics store
    """
    hour_of_day = datetime.now(timezone.utc).hour

    # 1 · Rule layer
    rule_result = analyze_transaction_risk(
        amount=payload.amount,
        account_age_days=payload.account_age_days,
        recent_transfers_count=payload.recent_transfers_count,
    )

    # 2 · ML layer
    ml_result = fraud_model.score(
        amount=payload.amount,
        account_age_days=payload.account_age_days,
        recent_transfers_count=payload.recent_transfers_count,
        hour_of_day=hour_of_day,
    )

    # 3 · Hybrid score (weighted blend)
    combined_score = int(
        0.55 * rule_result["risk_score"] + 0.45 * ml_result["ml_score"]
    )
    combined_score = max(0, min(100, combined_score))

    # 4 · Start from the rule action, then let ML escalate
    final_action = rule_result["action"]
    reasons: list[str] = list(rule_result["reasons"])

    if ml_result["is_anomaly"] and final_action == "APPROVE":
        final_action = "FLAG"
        reasons.append(
            "ML anomaly: transaction deviates significantly from baseline behaviour"
        )

    if combined_score >= 80 and final_action != "REJECT":
        final_action = "REJECT"
        reasons.append(
            f"Hybrid risk score {combined_score}/100 exceeds rejection threshold"
        )

    # 5 · Persist to analytics store
    analytics.record(
        user_id=payload.user_id,
        amount=payload.amount,
        risk_score=combined_score,
        ml_score=ml_result["ml_score"],
        action=final_action,
        is_anomaly=ml_result["is_anomaly"],
        reasons=reasons,
    )

    return {
        "risk_score":  combined_score,
        "action":      final_action,
        "reasons":     reasons,
        # Transparency fields
        "rule_score":  rule_result["risk_score"],
        "ml_score":    ml_result["ml_score"],
        "is_anomaly":  ml_result["is_anomaly"],
    }


# ── Analytics ─────────────────────────────────────────────────────────────────

@app.get("/analytics/summary", tags=["Analytics"])
async def get_analytics_summary(user: dict = Depends(verify_jwt)):
    """
    High-level statistics across all transactions analyzed in this session:
    totals, action breakdown, approval/rejection rates, volume stats, risk stats.
    """
    return analytics.get_summary()


@app.get("/analytics/flagged", tags=["Analytics"])
async def get_flagged_transactions(
    limit: int = 20,
    user: dict = Depends(verify_jwt),
):
    """Most recent FLAG and REJECT transactions, newest first."""
    return {"flagged": analytics.get_recent_flagged(limit=limit)}


@app.get("/analytics/risk-distribution", tags=["Analytics"])
async def get_risk_distribution(user: dict = Depends(verify_jwt)):
    """
    Bucketed breakdown of combined risk scores:
      low (0-25) / medium (26-50) / high (51-75) / critical (76-100)
    """
    return analytics.get_risk_distribution()


@app.get("/analytics/top-risky-users", tags=["Analytics"])
async def get_top_risky_users(
    limit: int = 10,
    user: dict = Depends(verify_jwt),
):
    """Users ranked by average combined risk score (descending)."""
    return {"top_risky_users": analytics.get_top_risky_users(limit=limit)}
