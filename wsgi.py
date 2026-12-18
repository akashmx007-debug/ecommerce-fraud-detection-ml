import os
from waitress import serve
from app import app, start_model_warmup

if __name__ == "__main__":
    render_port = os.environ.get("PORT")
    default_host = "0.0.0.0" if render_port else "127.0.0.1"
    host = os.environ.get("FLASK_HOST", default_host)
    port = int(render_port or os.environ.get("FLASK_PORT", "5000"))
    start_model_warmup(delay_seconds=2.0)
    print(f"Serving FraudGuard ML (production WSGI) on http://{host}:{port}", flush=True)
    serve(app, host=host, port=port, threads=4)
