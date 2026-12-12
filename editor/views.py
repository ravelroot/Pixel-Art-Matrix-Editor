from datetime import UTC, datetime
from functools import lru_cache
from pathlib import Path

from django.conf import settings
from django.http import FileResponse, Http404, HttpResponse
from django.views.decorators.clickjacking import xframe_options_sameorigin
from django.views.decorators.csrf import ensure_csrf_cookie
from django.views.decorators.http import last_modified, require_GET, require_safe

PAGE = Path(__file__).resolve().parent / "static" / "editor" / "index.html"
MANUAL = settings.BASE_DIR / "Manual-Crivo.pdf"


def _build_page():
    html = PAGE.read_text(encoding="utf-8")
    return html.replace('<base href="./">', f'<base href="{settings.STATIC_URL}editor/">', 1)


@lru_cache(maxsize=1)
def _cached_page():
    return _build_page()


@require_GET
@ensure_csrf_cookie
def home(request):
    html = _build_page() if settings.DEBUG else _cached_page()
    response = HttpResponse(html, content_type="text/html; charset=utf-8")
    response["Cache-Control"] = "no-cache"
    return response


def _manual_changed(request):
    return datetime.fromtimestamp(MANUAL.stat().st_mtime, tz=UTC) if MANUAL.is_file() else None


@require_safe
@last_modified(_manual_changed)
@xframe_options_sameorigin
def manual(request):
    if not MANUAL.is_file():
        raise Http404("Manual não encontrado.")
    response = FileResponse(MANUAL.open("rb"), content_type="application/pdf")
    response["Content-Disposition"] = f'inline; filename="{MANUAL.name}"'
    response["Content-Security-Policy"] = "frame-ancestors 'self'"
    response["Cache-Control"] = "no-cache"
    return response
