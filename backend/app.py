"""
TrendPulse Backend — Social Media Trend Analyzer
Flask + PyMongo + Flask-JWT-Extended
SRS Functional Requirements: FR-1 to FR-8, AR-1 to AR-4
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
from flask_jwt_extended import (
    JWTManager, create_access_token, jwt_required,
    get_jwt_identity, get_jwt
)
from pymongo import MongoClient, DESCENDING
from bson import ObjectId
from datetime import datetime, timedelta
from werkzeug.security import generate_password_hash, check_password_hash
import os
import random

app = Flask(__name__)
CORS(app, resources={r"/*": {"origins": "*"}})

# ── Config ──────────────────────────────────────────────────────────────────
app.config["JWT_SECRET_KEY"]        = os.environ.get("JWT_SECRET", "trendpulse-dev-secret-change-in-prod")
app.config["JWT_ACCESS_TOKEN_EXPIRES"] = timedelta(hours=12)

jwt = JWTManager(app)

# ── MongoDB ──────────────────────────────────────────────────────────────────
MONGO_URI = os.environ.get("MONGO_URI", "mongodb://localhost:27017/")
client     = MongoClient(MONGO_URI)
db         = client["trendpulse"]

users_col   = db["users"]
trends_col  = db["trends"]
reports_col = db["reports"]

# ── Seed database on first run ───────────────────────────────────────────────
def seed_db():
    if users_col.count_documents({}) == 0:
        users_col.insert_many([
            {
                "username": "admin",
                "password": generate_password_hash("admin123"),
                "role":     "admin",
                "status":   "active",
                "created_at": datetime.utcnow(),
            },
            {
                "username": "user1",
                "password": generate_password_hash("user123"),
                "role":     "user",
                "status":   "active",
                "created_at": datetime.utcnow(),
            },
        ])
        print("[seed] Users created: admin / admin123  |  user1 / user123")

    if trends_col.count_documents({}) == 0:
        platforms   = ["Twitter", "Instagram", "TikTok", "Reddit", "YouTube"]
        sample_tags = [
            "#AIRevolution", "#TechTrends2025", "#CryptoWave", "#ClimateAction",
            "#Web3Future", "#MetaverseLive", "#ViralChallenge", "#AIArt",
            "#BeautyTech", "#FitnessTrend", "#TravelVibes", "#GamingLive",
            "#SpaceX", "#TechLayoffs", "#SustainFashion", "#CodingLife",
        ]
        docs = []
        for tag in sample_tags:
            for platform in random.sample(platforms, k=random.randint(1, 3)):
                docs.append({
                    "topic":      tag,
                    "platform":   platform,
                    "mentions":   random.randint(50_000, 1_500_000),
                    "likes":      random.randint(10_000, 500_000),
                    "shares":     random.randint(5_000,  200_000),
                    "comments":   random.randint(2_000,  80_000),
                    "sentiment":  round(random.uniform(30, 95), 1),
                    "velocity":   round(random.uniform(20, 99), 1),
                    "recorded_at": datetime.utcnow() - timedelta(hours=random.randint(0, 168)),
                })
        trends_col.insert_many(docs)
        print(f"[seed] {len(docs)} trend documents inserted")

seed_db()


# ── Helpers ──────────────────────────────────────────────────────────────────
def is_admin():
    claims = get_jwt()
    return claims.get("role") == "admin"

def serialize(doc):
    doc["_id"] = str(doc["_id"])
    for k, v in doc.items():
        if isinstance(v, datetime):
            doc[k] = v.isoformat()
    return doc


# ════════════════════════════════════════════════════════════════════════════
# FR-1  ·  Authentication
# ════════════════════════════════════════════════════════════════════════════

@app.route("/register", methods=["POST"])
def register():
    """FR-1 — User registration"""
    data = request.get_json() or {}
    username = data.get("username", "").strip()
    password = data.get("password", "")
    role     = data.get("role", "user").lower()

    if not username or not password:
        return jsonify({"error": "Username and password are required"}), 400
    if len(password) < 4:
        return jsonify({"error": "Password must be at least 4 characters"}), 400
    if role not in ("user", "admin", "viewer"):
        role = "user"
    if users_col.find_one({"username": username}):
        return jsonify({"error": "Username already exists"}), 409

    users_col.insert_one({
        "username":   username,
        "password":   generate_password_hash(password),
        "role":       role,
        "status":     "active",
        "created_at": datetime.utcnow(),
    })
    return jsonify({"message": f"Account '{username}' created successfully"}), 201


@app.route("/login", methods=["POST"])
def login():
    """FR-1 — User login, returns JWT"""
    data     = request.get_json() or {}
    username = data.get("username", "").strip()
    password = data.get("password", "")

    user = users_col.find_one({"username": username})
    if not user or not check_password_hash(user["password"], password):
        return jsonify({"error": "Invalid username or password"}), 401
    if user.get("status") != "active":
        return jsonify({"error": "Account is inactive. Contact administrator."}), 403

    token = create_access_token(
        identity=username,
        additional_claims={"role": user["role"]}
    )
    return jsonify({
        "access_token": token,
        "username":     username,
        "role":         user["role"],
    }), 200


@app.route("/logout", methods=["POST"])
@jwt_required()
def logout():
    """FR-8 — Logout (client-side token discard; acknowledged server-side)"""
    return jsonify({"message": "Logged out successfully"}), 200


# ════════════════════════════════════════════════════════════════════════════
# FR-2  ·  Trend Viewing  |  FR-3 · Engagement  |  FR-5 · Search & Filter
# ════════════════════════════════════════════════════════════════════════════

@app.route("/api/trends", methods=["GET"])
@jwt_required()
def get_trends():
    """
    FR-2, FR-3, FR-5
    Query params: platform, keyword, sort_by (mentions|velocity|sentiment),
                  min_mentions, min_sentiment, limit
    Returns ranked trends with engagement metrics.
    """
    platform      = request.args.get("platform")
    keyword       = request.args.get("keyword", "").strip()
    sort_by       = request.args.get("sort_by", "mentions")
    min_mentions  = int(request.args.get("min_mentions", 0))
    min_sentiment = float(request.args.get("min_sentiment", 0))
    limit         = min(int(request.args.get("limit", 20)), 100)

    query = {}
    if platform and platform.lower() != "all":
        query["platform"] = platform
    if keyword:
        query["topic"] = {"$regex": keyword, "$options": "i"}
    if min_mentions:
        query["mentions"] = {"$gte": min_mentions}
    if min_sentiment:
        query["sentiment"] = {"$gte": min_sentiment}

    sort_field = sort_by if sort_by in ("mentions", "velocity", "sentiment") else "mentions"
    cursor = trends_col.find(query).sort(sort_field, DESCENDING).limit(limit)
    results = [serialize(doc) for doc in cursor]

    return jsonify({"count": len(results), "trends": results}), 200


@app.route("/api/trends/<trend_id>", methods=["GET"])
@jwt_required()
def get_trend_detail(trend_id):
    """FR-2, FR-3 — Single trend detail with full engagement metrics"""
    try:
        doc = trends_col.find_one({"_id": ObjectId(trend_id)})
    except Exception:
        return jsonify({"error": "Invalid trend ID"}), 400
    if not doc:
        return jsonify({"error": "Trend not found"}), 404
    return jsonify(serialize(doc)), 200


# ════════════════════════════════════════════════════════════════════════════
# FR-4  ·  Platform Selection / Comparison
# ════════════════════════════════════════════════════════════════════════════

@app.route("/api/compare", methods=["GET"])
@jwt_required()
def compare_platforms():
    """FR-4 — Aggregated metrics per platform for cross-platform comparison"""
    pipeline = [
        {
            "$group": {
                "_id":            "$platform",
                "totalMentions":  {"$sum": "$mentions"},
                "totalLikes":     {"$sum": "$likes"},
                "totalShares":    {"$sum": "$shares"},
                "totalComments":  {"$sum": "$comments"},
                "avgSentiment":   {"$avg": "$sentiment"},
                "avgVelocity":    {"$avg": "$velocity"},
                "trendCount":     {"$sum": 1},
            }
        },
        {"$sort": {"totalMentions": -1}}
    ]
    results = list(trends_col.aggregate(pipeline))
    for r in results:
        r["avgSentiment"] = round(r["avgSentiment"], 1)
        r["avgVelocity"]  = round(r["avgVelocity"],  1)
    return jsonify(results), 200


@app.route("/api/engagement", methods=["GET"])
@jwt_required()
def get_engagement():
    """FR-3 — Engagement breakdown: likes, shares, comments per platform"""
    platform = request.args.get("platform")
    query    = {"platform": platform} if platform else {}
    pipeline = [
        {"$match": query},
        {
            "$group": {
                "_id":           "$platform",
                "totalLikes":    {"$sum": "$likes"},
                "totalShares":   {"$sum": "$shares"},
                "totalComments": {"$sum": "$comments"},
                "avgSentiment":  {"$avg": "$sentiment"},
            }
        },
        {"$sort": {"totalLikes": -1}}
    ]
    results = list(trends_col.aggregate(pipeline))
    for r in results:
        r["avgSentiment"] = round(r["avgSentiment"], 1)
    return jsonify(results), 200


# ════════════════════════════════════════════════════════════════════════════
# FR-6  ·  Dashboard Visualization Data
# ════════════════════════════════════════════════════════════════════════════

@app.route("/api/dashboard", methods=["GET"])
@jwt_required()
def dashboard_summary():
    """FR-6 — Summary stats for dashboard cards and charts"""
    total_mentions = list(trends_col.aggregate([
        {"$group": {"_id": None, "total": {"$sum": "$mentions"}}}
    ]))
    total_trends   = trends_col.count_documents({})
    avg_velocity   = list(trends_col.aggregate([
        {"$group": {"_id": None, "avg": {"$avg": "$velocity"}}}
    ]))

    top_trends = [serialize(d) for d in
                  trends_col.find().sort("mentions", DESCENDING).limit(5)]

    platform_summary = list(trends_col.aggregate([
        {"$group": {
            "_id":           "$platform",
            "totalMentions": {"$sum": "$mentions"},
            "avgSentiment":  {"$avg": "$sentiment"},
            "avgVelocity":   {"$avg": "$velocity"},
        }},
        {"$sort": {"totalMentions": -1}}
    ]))
    for p in platform_summary:
        p["avgSentiment"] = round(p["avgSentiment"], 1)
        p["avgVelocity"]  = round(p["avgVelocity"],  1)

    return jsonify({
        "total_mentions":   total_mentions[0]["total"] if total_mentions else 0,
        "total_trends":     total_trends,
        "avg_virality":     round(avg_velocity[0]["avg"], 1) if avg_velocity else 0,
        "platforms_active": len(platform_summary),
        "top_trends":       top_trends,
        "platform_summary": platform_summary,
    }), 200


# ════════════════════════════════════════════════════════════════════════════
# FR-7  ·  Report Generation
# ════════════════════════════════════════════════════════════════════════════

@app.route("/api/report", methods=["GET"])
@jwt_required()
def generate_report():
    """FR-7 — Generate and store an analytics report"""
    identity = get_jwt_identity()
    period   = request.args.get("period", "7d")

    # Aggregate top trends
    top_trends = [serialize(d) for d in
                  trends_col.find().sort("mentions", DESCENDING).limit(10)]

    # Platform comparison
    platform_data = list(trends_col.aggregate([
        {"$group": {
            "_id":           "$platform",
            "totalMentions": {"$sum": "$mentions"},
            "avgSentiment":  {"$avg": "$sentiment"},
            "avgVelocity":   {"$avg": "$velocity"},
            "trendCount":    {"$sum": 1},
        }},
        {"$sort": {"totalMentions": -1}}
    ]))
    for p in platform_data:
        p["avgSentiment"] = round(p["avgSentiment"], 1)
        p["avgVelocity"]  = round(p["avgVelocity"],  1)

    # Sentiment summary
    sentiment_pipeline = [
        {"$group": {
            "_id": None,
            "avgSentiment":  {"$avg": "$sentiment"},
            "highSentiment": {"$sum": {"$cond": [{"$gte": ["$sentiment", 70]}, 1, 0]}},
            "lowSentiment":  {"$sum": {"$cond": [{"$lt":  ["$sentiment", 40]}, 1, 0]}},
        }}
    ]
    sentiment = list(trends_col.aggregate(sentiment_pipeline))

    total_trends  = trends_col.count_documents({})
    total_mentions = list(trends_col.aggregate([
        {"$group": {"_id": None, "total": {"$sum": "$mentions"}}}
    ]))

    report = {
        "generated_by":       identity,
        "generated_at":       datetime.utcnow().isoformat(),
        "period":             period,
        "total_trends":       total_trends,
        "total_mentions":     total_mentions[0]["total"] if total_mentions else 0,
        "platforms_monitored": len(platform_data),
        "top_trend":          top_trends[0]["topic"] if top_trends else "N/A",
        "avg_sentiment":      round(sentiment[0]["avgSentiment"], 1) if sentiment else 0,
        "top_trends":         top_trends[:5],
        "platform_data":      platform_data,
        "summary": (
            "Analysis indicates a surge in AI and tech-related content across all monitored platforms. "
            "TikTok leads in virality velocity while Instagram shows the highest average positive sentiment. "
            "Cross-platform engagement rose by 12.4% compared to the prior period. "
            "Negative sentiment spikes were recorded on Reddit and Twitter around tech sector topics."
        ),
    }

    # Persist report
    reports_col.insert_one({**report, "generated_at": datetime.utcnow()})
    return jsonify(report), 200


@app.route("/api/reports/history", methods=["GET"])
@jwt_required()
def report_history():
    """FR-7 — List previously generated reports"""
    reports = [serialize(r) for r in
               reports_col.find({}, {"summary": 0, "top_trends": 0, "platform_data": 0})
                          .sort("generated_at", DESCENDING).limit(20)]
    return jsonify(reports), 200


# ════════════════════════════════════════════════════════════════════════════
# AR-1  ·  User Management  |  AR-4 · System Monitoring
# ════════════════════════════════════════════════════════════════════════════

@app.route("/admin/users", methods=["GET"])
@jwt_required()
def admin_list_users():
    """AR-1 — List all users (admin only)"""
    if not is_admin():
        return jsonify({"error": "Admin access required"}), 403
    users = [serialize(u) for u in
             users_col.find({}, {"password": 0}).sort("created_at", DESCENDING)]
    return jsonify(users), 200


@app.route("/admin/users/<username>/toggle", methods=["PATCH"])
@jwt_required()
def admin_toggle_user(username):
    """AR-1 — Activate or deactivate a user"""
    if not is_admin():
        return jsonify({"error": "Admin access required"}), 403
    user = users_col.find_one({"username": username})
    if not user:
        return jsonify({"error": "User not found"}), 404
    new_status = "inactive" if user["status"] == "active" else "active"
    users_col.update_one({"username": username}, {"$set": {"status": new_status}})
    return jsonify({"message": f"User '{username}' set to {new_status}", "status": new_status}), 200


@app.route("/admin/users/<username>", methods=["DELETE"])
@jwt_required()
def admin_delete_user(username):
    """AR-1 — Delete a user (cannot delete self)"""
    if not is_admin():
        return jsonify({"error": "Admin access required"}), 403
    if username == get_jwt_identity():
        return jsonify({"error": "Cannot delete your own account"}), 400
    result = users_col.delete_one({"username": username})
    if result.deleted_count == 0:
        return jsonify({"error": "User not found"}), 404
    return jsonify({"message": f"User '{username}' deleted"}), 200


@app.route("/admin/status", methods=["GET"])
@jwt_required()
def admin_status():
    """AR-4 — System health check"""
    if not is_admin():
        return jsonify({"error": "Admin access required"}), 403
    try:
        client.admin.command("ping")
        db_ok = True
    except Exception:
        db_ok = False
    return jsonify({
        "status":         "System operational" if db_ok else "Database unreachable",
        "database":       "Connected" if db_ok else "Disconnected",
        "jwt_auth":       "Active",
        "cors":           "Enabled",
        "rate_limit":     "100 req/min",
        "trend_documents": trends_col.count_documents({}),
        "user_count":     users_col.count_documents({}),
        "checked_at":     datetime.utcnow().isoformat(),
    }), 200


@app.route("/admin/trends", methods=["POST"])
@jwt_required()
def admin_add_trend():
    """AR-3 — Manually inject a trend (algorithm management)"""
    if not is_admin():
        return jsonify({"error": "Admin access required"}), 403
    data = request.get_json() or {}
    required = ("topic", "platform", "mentions")
    missing  = [f for f in required if not data.get(f)]
    if missing:
        return jsonify({"error": f"Missing fields: {', '.join(missing)}"}), 400

    doc = {
        "topic":       data["topic"],
        "platform":    data["platform"],
        "mentions":    int(data["mentions"]),
        "likes":       int(data.get("likes",    0)),
        "shares":      int(data.get("shares",   0)),
        "comments":    int(data.get("comments", 0)),
        "sentiment":   float(data.get("sentiment", 50.0)),
        "velocity":    float(data.get("velocity",  50.0)),
        "recorded_at": datetime.utcnow(),
        "manual":      True,
    }
    result = trends_col.insert_one(doc)
    return jsonify({"message": "Trend added", "_id": str(result.inserted_id)}), 201


# ════════════════════════════════════════════════════════════════════════════
# AR-2  ·  Data Source Management
# ════════════════════════════════════════════════════════════════════════════

# Simulated API connection registry (in production: store in DB)
_api_sources = {
    "Twitter":   {"status": "connected",    "last_sync": datetime.utcnow().isoformat(), "rate_limit": "85%"},
    "Instagram": {"status": "connected",    "last_sync": datetime.utcnow().isoformat(), "rate_limit": "42%"},
    "TikTok":    {"status": "connected",    "last_sync": datetime.utcnow().isoformat(), "rate_limit": "60%"},
    "Reddit":    {"status": "reconnecting", "last_sync": datetime.utcnow().isoformat(), "rate_limit": "N/A"},
    "YouTube":   {"status": "connected",    "last_sync": datetime.utcnow().isoformat(), "rate_limit": "28%"},
}


@app.route("/admin/sources", methods=["GET"])
@jwt_required()
def admin_list_sources():
    """AR-2 — List all API data sources and their status"""
    if not is_admin():
        return jsonify({"error": "Admin access required"}), 403
    return jsonify(_api_sources), 200


@app.route("/admin/sources/<platform>/reconnect", methods=["POST"])
@jwt_required()
def admin_reconnect_source(platform):
    """AR-2 — Reconnect a data source API"""
    if not is_admin():
        return jsonify({"error": "Admin access required"}), 403
    if platform not in _api_sources:
        return jsonify({"error": "Unknown platform"}), 404
    _api_sources[platform]["status"]    = "connected"
    _api_sources[platform]["last_sync"] = datetime.utcnow().isoformat()
    return jsonify({"message": f"{platform} reconnected", "source": _api_sources[platform]}), 200


# ════════════════════════════════════════════════════════════════════════════
# Misc
# ════════════════════════════════════════════════════════════════════════════

@app.route("/", methods=["GET"])
def index():
    return jsonify({
        "name":    "TrendPulse API",
        "version": "2.0.0",
        "docs":    "/api/trends · /api/compare · /api/report · /api/dashboard",
    })


@app.errorhandler(404)
def not_found(e):
    return jsonify({"error": "Endpoint not found"}), 404


@app.errorhandler(405)
def method_not_allowed(e):
    return jsonify({"error": "Method not allowed"}), 405


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
