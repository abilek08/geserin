import os
import time
import logging
from pathlib import Path
from flask import Flask, render_template, jsonify, request, g
from database import close_db, run_migrations
from utils.errors import AppError
from routes.product_routes import product_bp
from routes.transaction_routes import transaction_bp
from routes.category_routes import category_bp

# Pastikan folder logs ada
LOGS_DIR = Path(__file__).parent / "logs"
LOGS_DIR.mkdir(parents=True, exist_ok=True)

# Logger setup
logging.basicConfig(
    level=logging.INFO,
    format="[%(asctime)s] [%(levelname)s] %(message)s",
    handlers=[
        logging.FileHandler(LOGS_DIR / "app.log", encoding="utf-8"),
        logging.StreamHandler(),
    ],
)
logger = logging.getLogger("pos-kasir")

app = Flask(
    __name__,
    template_folder=str(Path(__file__).parent / "templates"),
    static_folder=str(Path(__file__).parent / "static"),
)

# Registrasi teardown database connection
app.teardown_appcontext(close_db)

# Middleware logging request
@app.before_request
def start_timer():
    g.start_time = time.time()


@app.after_request
def log_request(response):
    if hasattr(g, "start_time"):
        duration_ms = int((time.time() - g.start_time) * 1000)
        logger.info(
            f"{request.method} {request.path} {response.status_code} - {duration_ms}ms"
        )
    return response


# Route Frontend Web
@app.route("/")
def index():
    return render_template("index.html")


# API Blueprints
app.register_blueprint(product_bp, url_prefix="/api/v1/products")
app.register_blueprint(transaction_bp, url_prefix="/api/v1/transactions")
app.register_blueprint(category_bp, url_prefix="/api/v1/categories")


# Error Handlers
@app.errorhandler(AppError)
def handle_app_error(err: AppError):
    return (
        jsonify({"error": {"code": err.code, "message": err.message}}),
        err.status_code,
    )


@app.errorhandler(404)
def handle_not_found(e):
    if request.path.startswith("/api/"):
        return (
            jsonify({"error": {"code": "NOT_FOUND", "message": "Endpoint tidak ditemukan"}}),
            404,
        )
    return e


@app.errorhandler(Exception)
def handle_unexpected_error(err: Exception):
    logger.exception(f"Unhandled Exception: {err}")
    return (
        jsonify(
            {
                "error": {
                    "code": "INTERNAL_SERVER_ERROR",
                    "message": "Terjadi kesalahan internal pada server",
                }
            }
        ),
        500,
    )


def initialize_app():
    """Menjalankan migrasi database SQLite."""
    try:
        run_migrations()
        logger.info("Database SQLite berhasil diinisialisasi.")
    except Exception as e:
        logger.error(f"Gagal inisialisasi database: {e}")
        raise


if __name__ == "__main__":
    initialize_app()
    port = int(os.environ.get("PORT", 5000))
    host = os.environ.get("HOST", "0.0.0.0")
    print(f"\n==========================================")
    print(f" Aplikasi Kasir (Python Flask) Berjalan!")
    print(f" Buka di Browser: http://localhost:{port}")
    print(f" API Base URL:    http://localhost:{port}/api/v1")
    print(f"==========================================\n")
    app.run(host=host, port=port, debug=True)
