import os
import jwt
from dotenv import load_dotenv
from fastapi import HTTPException, Security
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

load_dotenv()

# Re-use exact same JWT strategy mapped explicitly in Node.js configurations
JWT_SECRET = os.getenv("JWT_SECRET", "change-me-to-a-long-random-string")

security = HTTPBearer()

async def verify_jwt(credentials: HTTPAuthorizationCredentials = Security(security)):
    try:
        # Cross-application symmetry: Validate identical HS256 tokens decoded blindly
        decoded = jwt.decode(credentials.credentials, JWT_SECRET, algorithms=["HS256"])
        return decoded
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token has expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")
