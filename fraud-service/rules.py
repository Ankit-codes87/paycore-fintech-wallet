"""
rules.py — Rule-based risk scoring engine.

Works alongside the ML model as the deterministic layer.
Each rule adds a weighted score; the final action is:
  REJECT  : score >= 80
  FLAG    : score 30–79
  APPROVE : score < 30
"""


def analyze_transaction_risk(
    amount: float,
    account_age_days: int,
    recent_transfers_count: int,
) -> dict:
    score = 0
    reasons: list[str] = []

    # ── Amount rules ─────────────────────────────────────────────────

    if amount > 10_000:
        score += 90
        reasons.append(f"Critical amount: ${amount:,.2f} exceeds $10,000 hard limit")
    elif amount > 5_000:
        score += 60
        reasons.append(f"High amount: ${amount:,.2f} exceeds $5,000 threshold")
    elif amount > 2_000:
        score += 20
        reasons.append(f"Elevated amount: ${amount:,.2f} exceeds $2,000")

    # ── Account-age rules ─────────────────────────────────────────────

    if account_age_days < 1:
        score += 80
        reasons.append("Brand-new account: created less than 24 hours ago")
    elif account_age_days < 7:
        score += 30
        reasons.append(f"Young account: only {account_age_days} day(s) old")
    elif account_age_days < 30:
        score += 10
        reasons.append(f"Relatively new account: {account_age_days} days old")

    # ── Velocity rules (30-day transfer count) ────────────────────────

    if recent_transfers_count > 30:
        score += 70
        reasons.append(
            f"Critical velocity: {recent_transfers_count} transfers in the last 30 days"
        )
    elif recent_transfers_count > 20:
        score += 50
        reasons.append(
            f"High velocity: {recent_transfers_count} transfers in the last 30 days"
        )
    elif recent_transfers_count > 10:
        score += 25
        reasons.append(
            f"Elevated velocity: {recent_transfers_count} transfers in the last 30 days"
        )

    # ── Compound risk: new account + large amount ─────────────────────

    if account_age_days < 7 and amount > 1_000:
        score += 30
        reasons.append("Compound risk: large transfer from a young account")

    # ── Determine action ──────────────────────────────────────────────

    score = min(score, 100)  # cap at 100

    if score >= 80:
        action = "REJECT"
    elif score >= 30:
        action = "FLAG"
    else:
        action = "APPROVE"

    return {
        "risk_score": score,
        "action": action,
        "reasons": reasons,
    }
