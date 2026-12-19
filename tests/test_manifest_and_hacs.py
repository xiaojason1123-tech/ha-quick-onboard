"""Manifest, HACS metadata, translation parity, and privacy leak tests."""

from __future__ import annotations

import json
import re
import unittest
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[1]
COMPONENT_DIR = REPO_ROOT / "custom_components" / "quick_onboard"
FRONTEND_JS = COMPONENT_DIR / "frontend" / "quick-onboard-panel.js"

FORBIDDEN_PRIVACY_PATTERNS = [
    re.compile(r"192\.168\.\d+\.\d+"),
    re.compile(r"10\.0\.\d+\.\d+"),
    re.compile(r"timishome", re.IGNORECASE),
    re.compile(r"chuyun", re.IGNORECASE),
    re.compile(r"初云"),
    re.compile(r"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9\.[A-Za-z0-9_-]{20,}"),
]


def _flatten_keys(data: dict, prefix: str = "") -> set[str]:
    keys: set[str] = set()
    for key, val in data.items():
        full = f"{prefix}.{key}" if prefix else key
        if isinstance(val, dict):
            keys.update(_flatten_keys(val, full))
        else:
            keys.add(full)
    return keys


class TestManifestAndHacs(unittest.TestCase):
    """Validate Hassfest / HACS compliance and repo cleanliness."""

    def test_manifest_fields(self) -> None:
        manifest = json.loads((COMPONENT_DIR / "manifest.json").read_text(encoding="utf-8"))
        self.assertEqual(manifest["domain"], "quick_onboard")
        self.assertTrue(manifest["config_flow"])
        self.assertRegex(manifest["version"], r"^\d+\.\d+\.\d+$")
        self.assertIn("frontend", manifest["dependencies"])
        self.assertIn("http", manifest["dependencies"])
        self.assertIn("panel_custom", manifest["dependencies"])
        self.assertIn("documentation", manifest)
        self.assertIn("issue_tracker", manifest)
        self.assertIn("codeowners", manifest)
        self.assertIsInstance(manifest["codeowners"], list)
        self.assertGreater(len(manifest["codeowners"]), 0)

    def test_hacs_json(self) -> None:
        hacs = json.loads((REPO_ROOT / "hacs.json").read_text(encoding="utf-8"))
        self.assertIn("name", hacs)
        self.assertIn("homeassistant", hacs)
        self.assertRegex(hacs["homeassistant"], r"^202[5-9]\.\d+\.\d+$")

    def test_translations_key_parity(self) -> None:
        strings = json.loads((COMPONENT_DIR / "strings.json").read_text(encoding="utf-8"))
        en = json.loads((COMPONENT_DIR / "translations" / "en.json").read_text(encoding="utf-8"))
        zh = json.loads((COMPONENT_DIR / "translations" / "zh-Hans.json").read_text(encoding="utf-8"))

        base_keys = _flatten_keys(strings)
        self.assertEqual(base_keys, _flatten_keys(en), "en.json keys diverge from strings.json")
        self.assertEqual(base_keys, _flatten_keys(zh), "zh-Hans.json keys diverge from strings.json")
        self.assertGreater(len(base_keys), 0)

    def test_frontend_bundle_matches_const(self) -> None:
        const_text = (COMPONENT_DIR / "const.py").read_text(encoding="utf-8")
        m = re.search(r'WEBCOMPONENT_NAME\s*=\s*"([^"]+)"', const_text)
        self.assertIsNotNone(m, "WEBCOMPONENT_NAME missing in const.py")
        component_name = m.group(1)

        self.assertTrue(FRONTEND_JS.exists(), "Frontend JS file missing")
        js_text = FRONTEND_JS.read_text(encoding="utf-8")
        self.assertIn(f'customElements.define("{component_name}"', js_text)

        # Ensure version parity across manifest.json, const.py, and frontend/constants.js
        manifest = json.loads((COMPONENT_DIR / "manifest.json").read_text(encoding="utf-8"))
        v_const = re.search(r'VERSION\s*=\s*"([^"]+)"', const_text)
        self.assertIsNotNone(v_const, "VERSION missing in const.py")
        self.assertEqual(manifest["version"], v_const.group(1))

        fe_const = (COMPONENT_DIR / "frontend" / "constants.js").read_text(encoding="utf-8")
        v_fe = re.search(r'PANEL_VERSION\s*=\s*"([^"]+)"', fe_const)
        self.assertIsNotNone(v_fe, "PANEL_VERSION missing in frontend/constants.js")
        self.assertEqual(manifest["version"], v_fe.group(1))

    def test_zero_personal_data_leakage(self) -> None:
        skip_dirs = {".git", "__pycache__", ".pytest_cache", "node_modules"}
        for path in REPO_ROOT.rglob("*"):
            if not path.is_file():
                continue
            if any(part in skip_dirs for part in path.parts):
                continue
            if path.name == "test_manifest_and_hacs.py":
                continue
            try:
                content = path.read_text(encoding="utf-8")
            except UnicodeDecodeError:
                continue
            for pat in FORBIDDEN_PRIVACY_PATTERNS:
                self.assertIsNone(
                    pat.search(content),
                    f"Potential private data leak matching {pat.pattern!r} in {path}",
                )


if __name__ == "__main__":
    unittest.main()
