#!/usr/bin/env python3
"""Publish StyleLens v1.0.0 to Mozilla Firefox Add-ons Store (AMO API v5).

Reads AMO JWT credentials at runtime from /root/projects/CLAUDE.md without printing secrets.
Prerequisite: one-time acceptance of the Firefox Add-on Distribution Agreement at
https://addons.mozilla.org/en-US/developers/addon/api/key/.
"""

from __future__ import annotations

import base64
import hashlib
import hmac
import json
import pathlib
import re
import time
import urllib.error
import urllib.request
import uuid
import zipfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
EXT_DIR = ROOT / "extension"
ASSETS_DIR = ROOT / "assets"
XPI_PATH = pathlib.Path("/tmp/stylelens-1.0.0.xpi")


def load_amo_creds() -> tuple[str, str]:
    txt = pathlib.Path("/root/projects/CLAUDE.md").read_text(encoding="utf-8")
    idx = txt.find("# Firefox 插件商店（AMO）凭据")
    if idx == -1:
        raise RuntimeError("AMO credentials section not found in CLAUDE.md")
    block = txt[idx : idx + 600]
    iss = re.search(r"issuer[：:]\s*`?([A-Za-z0-9:_\-]+)`?", block, re.I)
    sec = re.search(r"secret[：:]\s*`?([A-Za-z0-9:_\-]+)`?", block, re.I)
    if not iss or not sec:
        raise RuntimeError("AMO issuer or secret missing")
    return iss.group(1), sec.group(1)


def make_jwt(iss: str, sec: str) -> str:
    now = int(time.time())
    b64u = lambda b: base64.urlsafe_b64encode(b).rstrip(b"=").decode("ascii")
    hdr = b64u(json.dumps({"alg": "HS256", "typ": "JWT"}).encode("utf-8"))
    pld = b64u(json.dumps({"iss": iss, "jti": str(uuid.uuid4()), "iat": now, "exp": now + 120}).encode("utf-8"))
    sig = b64u(hmac.new(sec.encode("utf-8"), f"{hdr}.{pld}".encode("utf-8"), hashlib.sha256).digest())
    return f"{hdr}.{pld}.{sig}"


def multipart(fields: dict[str, str], files: dict[str, tuple[str, bytes, str]]) -> tuple[bytes, str]:
    boundary = "----StyleLensBoundary" + uuid.uuid4().hex
    parts: list[bytes] = []
    for k, v in fields.items():
        parts.append(f'--{boundary}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode("utf-8"))
    for k, (fname, fbytes, ctype) in files.items():
        parts.append(
            f'--{boundary}\r\nContent-Disposition: form-data; name="{k}"; filename="{fname}"\r\nContent-Type: {ctype}\r\n\r\n'.encode("utf-8")
            + fbytes
            + b"\r\n"
        )
    parts.append(f"--{boundary}--\r\n".encode("utf-8"))
    return b"".join(parts), f"multipart/form-data; boundary={boundary}"


def api_req(iss: str, sec: str, url: str, method: str = "GET", data: bytes | None = None, content_type: str | None = None) -> tuple[int, dict]:
    headers = {"Authorization": f"JWT {make_jwt(iss, sec)}", "User-Agent": "stylelens-publisher/1.0"}
    if content_type:
        headers["Content-Type"] = content_type
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=45) as resp:
            return resp.status, json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as err:
        raw = err.read().decode("utf-8", "replace")
        print(f"HTTP {err.code} on {method} {url}: {raw[:1200]}")
        raise


def build_xpi() -> None:
    if XPI_PATH.exists():
        XPI_PATH.unlink()
    with zipfile.ZipFile(XPI_PATH, "w", zipfile.ZIP_DEFLATED) as zf:
        for p in sorted(EXT_DIR.rglob("*")):
            if p.is_file():
                zf.write(p, p.relative_to(EXT_DIR).as_posix())


def main() -> None:
    iss, sec = load_amo_creds()
    build_xpi()
    body, ct = multipart({"channel": "listed"}, {"upload": ("stylelens-1.0.0.xpi", XPI_PATH.read_bytes(), "application/x-xpinstall")})
    st, up = api_req(iss, sec, "https://addons.mozilla.org/api/v5/addons/upload/", "POST", body, ct)
    upload_uuid = up["uuid"]
    for _ in range(30):
        if up.get("processed"):
            break
        time.sleep(3)
        _, up = api_req(iss, sec, f"https://addons.mozilla.org/api/v5/addons/upload/{upload_uuid}/")
    if not up.get("valid"):
        raise RuntimeError(f"AMO validation failed: {json.dumps(up.get('validation'))[:1200]}")

    payload = {
        "slug": "stylelens",
        "name": {"en-US": "StyleLens — CSS, Tailwind & Token Inspector"},
        "summary": {"en-US": "Inspect computed CSS, fonts, colors & WCAG contrast on hover. Export CSS vars, Tailwind @theme tokens & audit reports."},
        "description": {
            "en-US": (
                "StyleLens is a fast, local-first CSS, Tailwind, and WCAG contrast inspector built for frontend engineers, designers, and agencies.\n\n"
                "FREE CORE (forever, no account required):\n"
                "- Live hover CSS, box dimensions, font family/size/weight & color swatches inside an isolated Shadow DOM HUD\n"
                "- Real-time WCAG contrast ratio & AA/AAA grade badge on hover\n"
                "- One-click Copy clean computed CSS block\n"
                "- Quick active-page color swatch & font family snapshot + contrast pass/fail counts\n\n"
                "OPTIONAL PRO LIFETIME ($19 one-time, zero subscriptions):\n"
                "- Full element-to-Tailwind utility class conversion\n"
                "- 4 design token exports: CSS Custom Properties (:root), Tailwind v4 @theme, Tailwind v3 config, and W3C Design Tokens JSON\n"
                "- Full WCAG contrast audit CSV & Markdown reports sorted worst-first\n"
                "- One-click inline SVG icon/asset extraction\n\n"
                "Purchase or retrieve your SL-PRO lifetime key at https://stylelens.windseed.app\n\n"
                "Note: Contrast audit outputs are for engineering and design review and do not constitute formal legal accessibility certification."
            )
        },
        "categories": {"firefox": ["web-development"]},
        "default_locale": "en-US",
        "requires_payment": True,
        "homepage": {"en-US": "https://stylelens.windseed.app"},
        "support_url": {"en-US": "https://stylelens.windseed.app/account"},
        "version": {
            "upload": upload_uuid,
            "license": "all-rights-reserved",
            "release_notes": {"en-US": "Initial release: live CSS, font, color & WCAG contrast hover inspector plus Pro design token exports, Tailwind conversion, and audit reports."},
        },
    }
    _, created = api_req(iss, sec, "https://addons.mozilla.org/api/v5/addons/addon/", "POST", json.dumps(payload).encode("utf-8"), "application/json")
    slug = created["slug"]

    ibody, ict = multipart({}, {"icon": ("icon-128.png", (EXT_DIR / "icons" / "icon-128.png").read_bytes(), "image/png")})
    api_req(iss, sec, f"https://addons.mozilla.org/api/v5/addons/addon/{slug}/", "PATCH", ibody, ict)

    captions = [
        "Hover any element to inspect computed CSS, typography, colors, and live WCAG contrast.",
        "Export page design tokens in 4 formats: CSS variables, Tailwind v4, Tailwind v3, and W3C JSON.",
        "Convert elements to Tailwind utilities, export WCAG audit reports, and extract inline SVGs.",
    ]
    for pos, (fname, cap) in enumerate(zip(["store-shot-1.png", "store-shot-2.png", "store-shot-3.png"], captions)):
        pbody, pct = multipart({"position": str(pos), "caption": json.dumps({"en-US": cap})}, {"image": (fname, (ASSETS_DIR / fname).read_bytes(), "image/png")})
        api_req(iss, sec, f"https://addons.mozilla.org/api/v5/addons/addon/{slug}/previews/", "POST", pbody, pct)

    _, final = api_req(iss, sec, f"https://addons.mozilla.org/api/v5/addons/addon/{slug}/")
    print(json.dumps({
        "id": final.get("id"),
        "slug": final.get("slug"),
        "status": final.get("status"),
        "url": final.get("url"),
        "icon_url": final.get("icon_url"),
        "previews_count": len(final.get("previews") or []),
    }, indent=2))


if __name__ == "__main__":
    main()
