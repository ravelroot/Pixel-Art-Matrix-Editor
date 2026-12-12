from pathlib import Path
from unittest import mock

from django.test import Client, TestCase

from editor import views
from editor.security import MANUAL_ORIGIN, WriteLimitMiddleware


class ManualTest(TestCase):
    def setUp(self):
        WriteLimitMiddleware.reset()
        self.client = Client()

    def test_serves_the_pdf_inline_and_only_to_its_own_page(self):
        r = self.client.get("/Manual-Crivo.pdf")
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r["Content-Type"], "application/pdf")
        self.assertEqual(r["Content-Disposition"], 'inline; filename="Manual-Crivo.pdf"')
        self.assertEqual(r["X-Frame-Options"], "SAMEORIGIN")
        self.assertEqual(r["Content-Security-Policy"], "frame-ancestors 'self'")
        self.assertEqual(r["X-Content-Type-Options"], "nosniff")
        self.assertEqual(r["Cross-Origin-Resource-Policy"], "same-origin")
        self.assertTrue(b"".join(r.streaming_content).startswith(b"%PDF-"))
        self.assertIn("Last-Modified", r)

    def test_answers_head_and_conditional_requests_and_refuses_writes(self):
        self.assertEqual(self.client.head("/Manual-Crivo.pdf").status_code, 200)
        changed = self.client.get("/Manual-Crivo.pdf")["Last-Modified"]
        self.assertEqual(self.client.get("/Manual-Crivo.pdf", headers={"If-Modified-Since": changed}).status_code, 304)
        self.assertEqual(self.client.post("/Manual-Crivo.pdf").status_code, 405)

    def test_missing_file_is_a_404_so_the_page_falls_back_to_the_online_copy(self):
        with mock.patch.object(views, "MANUAL", Path(views.MANUAL).with_name("Nao-Existe.pdf")):
            r = self.client.get("/Manual-Crivo.pdf")
        self.assertEqual(r.status_code, 404)
        self.assertIn("frame-ancestors 'none'", r["Content-Security-Policy"])

    def test_the_editor_page_can_show_the_local_and_the_online_manual(self):
        csp = self.client.get("/")["Content-Security-Policy"]
        self.assertIn(f"object-src 'self' {MANUAL_ORIGIN}", csp)
        self.assertIn(f"frame-src 'self' {MANUAL_ORIGIN}", csp, "Chrome shows the PDF of an <object> in a frame")
        self.assertIn("frame-ancestors 'none'", csp)
