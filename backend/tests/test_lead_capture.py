from uuid import uuid4

import pytest

from app.services.lead_capture import _extract_phone, _looks_like_contact_sharing


def test_extract_phone_last_10_digits():
    assert _extract_phone("My number is +91 98765 43210") == "9876543210"
    assert _extract_phone("call me at 0123456789") == "0123456789"
    assert _extract_phone("no number here") is None


def test_looks_like_contact_sharing():
    assert _looks_like_contact_sharing("My name is Rahul")
    assert _looks_like_contact_sharing("My phone is 9876543210")
    assert not _looks_like_contact_sharing("What is the price?")
