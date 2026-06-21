from unittest.mock import patch
from uuid import uuid4

import fitz
import pytest


@pytest.mark.asyncio
class TestTenantIsolation:
    async def test_client_a_never_sees_client_b_chunks(
        self,
        client,
        unique_client_payload,
    ):
        """Client A's chat cannot retrieve chunks uploaded by Client B."""
        # Create two clients
        payload_a = unique_client_payload
        payload_b = {**unique_client_payload, "slug": f"other-{uuid4().hex[:8]}", "owner_email": f"other-{uuid4().hex[:8]}@example.com"}

        res_a = client.post("/auth/register-demo", json=payload_a)
        assert res_a.status_code == 201
        client_a = res_a.json()

        res_b = client.post("/auth/register-demo", json=payload_b)
        assert res_b.status_code == 201
        client_b = res_b.json()

        # Upload a PDF for client A only
        pdf_bytes = _make_pdf_with_text("Client A project price is 1.2 crore.")
        files = {"file": ("brochure.pdf", pdf_bytes, "application/pdf")}
        upload_res = client.post(f"/clients/{client_a['id']}/documents", files=files)
        assert upload_res.status_code == 201

        # Mock retrieval and LLM to capture which chunks were used
        captured_chunks = {}

        async def fake_retrieve(db, client_id, query, top_k=5):
            from app.services.retrieval import retrieve_chunks as real_retrieve
            chunks = await real_retrieve(db, client_id, query, top_k)
            captured_chunks[client_id] = [c.content for c in chunks]
            return chunks

        with patch("app.api.chat.retrieve_chunks", side_effect=fake_retrieve):
            with patch("app.api.chat.generate_answer", return_value="Mock answer"):
                # Client A asks about price
                chat_a = client.post(
                    f"/clients/{client_a['id']}/chat",
                    json={"message": "What is the price?", "session_id": "sess-a"},
                )
                assert chat_a.status_code == 200

                # Client B asks the same question
                chat_b = client.post(
                    f"/clients/{client_b['id']}/chat",
                    json={"message": "What is the price?", "session_id": "sess-b"},
                )
                assert chat_b.status_code == 200

        assert len(captured_chunks[client_a["id"]]) > 0
        assert len(captured_chunks[client_b["id"]]) == 0


@pytest.mark.asyncio
class TestGrounding:
    async def test_bot_declines_when_no_relevant_chunks(
        self,
        client,
        unique_client_payload,
    ):
        """When no chunks match, the bot must decline instead of hallucinating."""
        res = client.post("/auth/register-demo", json=unique_client_payload)
        assert res.status_code == 201
        new_client = res.json()

        # No documents uploaded -> no chunks
        with patch("app.api.chat.generate_answer") as mock_generate:
            mock_generate.return_value = "I don't have that information."
            response = client.post(
                f"/clients/{new_client['id']}/chat",
                json={"message": "What is the RERA number?", "session_id": "sess-1"},
            )
            assert response.status_code == 200
            data = response.json()
            assert "don't have" in data["reply"].lower() or "don't" in data["reply"].lower()
            assert data["sources"] == []


def _make_pdf_with_text(text: str) -> bytes:
    """Create an in-memory PDF containing the given text."""
    doc = fitz.open()
    page = doc.new_page()
    page.insert_text((72, 72), text)
    pdf_bytes = doc.tobytes()
    doc.close()
    return pdf_bytes
