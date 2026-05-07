"""
analytics.py — In-memory transaction analytics store.

Records every /analyze call and exposes aggregated statistics
for the analytics endpoints. Thread-safe via a Lock.
"""

import threading
from datetime import datetime
from typing import Any


class TransactionAnalytics:
    _MAX_RECORDS = 10_000   # rolling window to keep memory bounded

    def __init__(self) -> None:
        self._records: list[dict[str, Any]] = []
        self._lock = threading.Lock()

    # ------------------------------------------------------------------
    # Write
    # ------------------------------------------------------------------

    def record(
        self,
        user_id: str,
        amount: float,
        risk_score: int,
        ml_score: float,
        action: str,
        is_anomaly: bool,
        reasons: list[str],
    ) -> None:
        entry = {
            "user_id": user_id,
            "amount": amount,
            "risk_score": risk_score,
            "ml_score": ml_score,
            "action": action,
            "is_anomaly": is_anomaly,
            "reasons": reasons,
            "timestamp": datetime.utcnow().isoformat() + "Z",
        }
        with self._lock:
            self._records.append(entry)
            # Trim to rolling window
            if len(self._records) > self._MAX_RECORDS:
                self._records = self._records[-self._MAX_RECORDS:]

    # ------------------------------------------------------------------
    # Read
    # ------------------------------------------------------------------

    def get_summary(self) -> dict:
        with self._lock:
            records = list(self._records)   # snapshot

        if not records:
            return {
                "total_analyzed": 0,
                "message": "No transactions analyzed yet.",
            }

        total = len(records)
        approved  = sum(1 for r in records if r["action"] == "APPROVE")
        flagged   = sum(1 for r in records if r["action"] == "FLAG")
        rejected  = sum(1 for r in records if r["action"] == "REJECT")
        anomalies = sum(1 for r in records if r["is_anomaly"])

        amounts      = [r["amount"]     for r in records]
        risk_scores  = [r["risk_score"] for r in records]
        ml_scores    = [r["ml_score"]   for r in records]

        return {
            "total_analyzed": total,
            "action_breakdown": {
                "approved":        approved,
                "flagged":         flagged,
                "rejected":        rejected,
                "approval_rate":   round(approved  / total * 100, 1),
                "flag_rate":       round(flagged   / total * 100, 1),
                "rejection_rate":  round(rejected  / total * 100, 1),
            },
            "ml_anomalies_detected": anomalies,
            "anomaly_rate":          round(anomalies / total * 100, 1),
            "amount_stats": {
                "total_volume": round(sum(amounts), 2),
                "average":      round(sum(amounts) / total, 2),
                "maximum":      round(max(amounts), 2),
                "minimum":      round(min(amounts), 2),
            },
            "risk_stats": {
                "avg_combined_score": round(sum(risk_scores) / total, 2),
                "avg_ml_score":       round(sum(ml_scores)   / total, 2),
                "high_risk_count":    sum(1 for s in risk_scores if s >= 50),
            },
        }

    def get_recent_flagged(self, limit: int = 20) -> list:
        with self._lock:
            flagged = [r for r in self._records if r["action"] in ("FLAG", "REJECT")]
        return sorted(flagged, key=lambda x: x["timestamp"], reverse=True)[:limit]

    def get_risk_distribution(self) -> dict:
        with self._lock:
            records = list(self._records)

        if not records:
            return {}

        buckets: dict[str, int] = {
            "low (0-25)":       0,
            "medium (26-50)":   0,
            "high (51-75)":     0,
            "critical (76-100)":0,
        }
        for r in records:
            s = r["risk_score"]
            if s <= 25:
                buckets["low (0-25)"] += 1
            elif s <= 50:
                buckets["medium (26-50)"] += 1
            elif s <= 75:
                buckets["high (51-75)"] += 1
            else:
                buckets["critical (76-100)"] += 1

        total = len(records)
        return {
            k: {"count": v, "percentage": round(v / total * 100, 1)}
            for k, v in buckets.items()
        }

    def get_top_risky_users(self, limit: int = 10) -> list:
        """Aggregate average risk score per user and return the top N."""
        with self._lock:
            records = list(self._records)

        user_scores: dict[str, list[float]] = {}
        for r in records:
            user_scores.setdefault(r["user_id"], []).append(r["risk_score"])

        ranked = [
            {
                "user_id": uid,
                "transaction_count": len(scores),
                "avg_risk_score": round(sum(scores) / len(scores), 2),
                "max_risk_score": max(scores),
            }
            for uid, scores in user_scores.items()
        ]
        ranked.sort(key=lambda x: x["avg_risk_score"], reverse=True)
        return ranked[:limit]


# Module-level singleton
analytics = TransactionAnalytics()
