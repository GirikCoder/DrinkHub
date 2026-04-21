from fastapi.testclient import TestClient
import sys
import os

sys.path.append(os.path.join(os.path.dirname(__file__), "backend"))

from backend.api import app

client = TestClient(app)

print("\n--- TEST 1: Agent 1 PROFILE ---")
res1 = client.post("/api/chat", json={"user_id": "hopdog", "query": "What are my tastes?"})
print("Action:", res1.json().get("action"))
print("Message:", res1.json().get("message"))

print("\n--- TEST 2: Agent 2 ITEM ---")
res2 = client.post("/api/chat", json={"user_id": "hopdog", "query": "Tell me about Kentucky Brunch Brand Stout."})
print("Action:", res2.json().get("action"))
print("Message:", res2.json().get("message"))

print("\n--- TEST 3: FULL RECOMMENDATION PIPELINE ---")
res3 = client.post("/api/chat", json={"user_id": "hopdog", "query": "Will I like Kentucky Brunch Brand Stout?"})
print("Action:", res3.json().get("action"))
print("Decision Message Preview:", res3.json().get("message")[:150])
if res3.json().get("drink"):
    print("Spawn Drink Config:", res3.json().get("drink").get("name"), "Rating:", res3.json().get("drink").get("rating"))

print("\n--- TEST 4: CUSTOM USER PERSONALIZATION ---")
client.post("/api/profile", json={"user_id": "giri_test_01", "tags": ["Hoppy", "Bitter"], "bitterness": 5})
res4 = client.post("/api/chat", json={"user_id": "giri_test_01", "query": "What are my tastes?"})
print("Action:", res4.json().get("action"))
print("Message:", res4.json().get("message"))

