"""Regression checks for the CSV transport used by the classification exporter.

Run: python3 -m unittest discover -s scripts/tests
"""
import importlib.util
from io import BytesIO
from pathlib import Path
import unittest
from unittest.mock import patch
from urllib.parse import parse_qs, urlparse

import pandas as pd

spec = importlib.util.spec_from_file_location(
    "classification_export", Path(__file__).resolve().parents[1] / "classificationtable_to_json.py"
)
exporter = importlib.util.module_from_spec(spec)
spec.loader.exec_module(exporter)

URL = "https://docs.google.com/spreadsheets/d/example/edit?gid=123#gid=123"


class ClassificationExportTests(unittest.TestCase):
    def test_default_worksheets_use_distinct_standard_csv_exports(self):
        for name, gid in [("classificationtable", "1416168823"), ("emotionmapping", "1101269810")]:
            with self.subTest(name=name):
                parsed = urlparse(exporter.google_sheets_csv_url(URL, name))
                self.assertEqual(parsed.path, "/spreadsheets/d/example/export")
                self.assertEqual(parse_qs(parsed.query), {"format": ["csv"], "gid": [gid]})

    def test_custom_gid_overrides_default_and_supports_zero(self):
        self.assertIn("gid=0", exporter.google_sheets_csv_url(URL, "custom tab", "0"))
        self.assertIn("gid=456", exporter.google_sheets_csv_url(URL, "classificationtable", "456"))
        with self.assertRaises(ValueError):
            exporter.google_sheets_csv_url(URL, "unknown tab")
        with self.assertRaises(ValueError):
            exporter.google_sheets_csv_url(URL, "custom tab", "not-a-number")

    def test_sparse_markers_and_literal_text_survive_csv_loading(self):
        # One X among many blanks must not disappear before JSON is generated.
        source = "AuthorYear,Year,Paper Nickname,VLAT,Country\n"
        source += "A 2026,2026,A,X,NA\n"
        source += "".join(f"B{i} 2026,2026,B{i},,Unknown\n" for i in range(30))
        source += ",,,,\n"
        with patch.object(exporter.urllib.request, "urlopen", return_value=BytesIO(source.encode())) as request:
            frame = exporter.load_google_sheet_csv(URL, "classificationtable", pd)
        self.assertIn("/export?format=csv&gid=1416168823", request.call_args.args[0])
        records = exporter.clean_records(frame.to_dict(orient="records"))
        self.assertEqual(sum(row["VLAT"] == "X" for row in records), 1)
        self.assertEqual(records[0]["Country"], "NA")
        self.assertIsNone(records[1]["VLAT"])
        self.assertEqual(records[0]["Year"], 2026)

    def test_current_and_legacy_column_names(self):
        canonical = "High-Level Design Element: Overall Design"
        legacy = "High-Level Design Element: Design Aesthetics"
        for frame in [pd.DataFrame({canonical: ["X"]}), pd.DataFrame({legacy: ["X"]})]:
            selected, missing = exporter.select_sheet_columns(frame, [canonical])
            self.assertEqual(missing, [])
            self.assertEqual(selected.iloc[0][canonical], "X")


if __name__ == "__main__":
    unittest.main()
