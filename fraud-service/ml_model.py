import numpy as np
from sklearn.ensemble import IsolationForest
from sklearn.preprocessing import StandardScaler
import logging

logger = logging.getLogger(__name__)


class FraudMLModel:
    """
    Anomaly-detection model using IsolationForest.

    Trained on synthetic 'normal' transaction data at startup.
    Scores new transactions by how much they deviate from that
    baseline — no labelled fraud data required.

    Features used:
      - log1p(amount)           : dollar value (log-scaled for skew)
      - account_age_days        : seniority of the sending account
      - recent_transfers_count  : 30-day transfer velocity
      - hour_of_day             : behavioural time-of-day signal
    """

    def __init__(self):
        self.model: IsolationForest | None = None
        self.scaler = StandardScaler()
        self._train()

    # ------------------------------------------------------------------
    # Training
    # ------------------------------------------------------------------

    def _hour_probability_distribution(self) -> np.ndarray:
        """Mimic human activity: high 9am-9pm, very low 2am-6am."""
        probs = np.ones(24)
        probs[0:5]   = 0.3   # deep night
        probs[9:21]  = 2.5   # business / evening hours
        probs[21:23] = 1.5   # late evening
        probs /= probs.sum()
        return probs

    def _generate_training_data(self, n_samples: int = 2000) -> np.ndarray:
        """Synthetic baseline that represents normal transaction behaviour."""
        rng = np.random.RandomState(42)

        # Amounts: mostly small, occasional medium
        amounts = np.concatenate([
            rng.lognormal(mean=4.5, sigma=1.2, size=1600),   # $10–$500
            rng.uniform(500, 2000, size=400),                  # $500–$2000
        ])

        # Account age: exponential with mean ≈ 6 months
        account_age = np.clip(rng.exponential(scale=180, size=n_samples), 1, 3650)

        # Transfer velocity: Poisson with λ=3, clipped
        recent_transfers = np.clip(rng.poisson(lam=3, size=n_samples), 0, 20)

        # Hour of day
        hour_of_day = rng.choice(24, size=n_samples,
                                  p=self._hour_probability_distribution())

        return np.column_stack([
            np.log1p(amounts),
            account_age,
            recent_transfers,
            hour_of_day,
        ])

    def _train(self) -> None:
        logger.info("[FraudML] Training IsolationForest on synthetic baseline data …")
        X = self._generate_training_data()
        self.scaler.fit(X)
        X_scaled = self.scaler.transform(X)

        self.model = IsolationForest(
            n_estimators=200,
            contamination=0.05,   # assume ≤5 % of transactions are outliers
            random_state=42,
            n_jobs=-1,
        )
        self.model.fit(X_scaled)
        logger.info("[FraudML] Training complete. Model is ready.")

    # ------------------------------------------------------------------
    # Inference
    # ------------------------------------------------------------------

    def score(
        self,
        amount: float,
        account_age_days: int,
        recent_transfers_count: int,
        hour_of_day: int,
    ) -> dict:
        """
        Returns:
            ml_score    : 0–100, higher = more anomalous
            is_anomaly  : bool, True when IsolationForest predicts outlier
            raw_score   : raw decision_function value (debugging aid)
        """
        features = np.array([[
            np.log1p(amount),
            float(account_age_days),
            float(recent_transfers_count),
            float(hour_of_day),
        ]])
        features_scaled = self.scaler.transform(features)

        # decision_function: negative → anomalous, positive → inlier
        raw = float(self.model.decision_function(features_scaled)[0])
        prediction = int(self.model.predict(features_scaled)[0])   # -1 or 1

        # Normalise to 0–100 (higher = more suspicious)
        # Empirically, scores live in roughly [-0.6, 0.4]; we map to [0, 100]
        ml_score = max(0.0, min(100.0, (-raw + 0.2) * 150.0))

        return {
            "ml_score": round(ml_score, 2),
            "is_anomaly": prediction == -1,
            "raw_score": round(raw, 4),
        }


# Module-level singleton — loaded once at FastAPI startup
fraud_model = FraudMLModel()
