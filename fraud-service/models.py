from pydantic import BaseModel, Field


class TransactionPayload(BaseModel):
    user_id: str
    amount: float = Field(..., gt=0, description="Transfer amount in USD (must be positive)")
    account_age_days: int = Field(..., ge=0, description="Sender account age in days")
    recent_transfers_count: int = Field(..., ge=0, description="Number of transfers by sender in last 30 days")
