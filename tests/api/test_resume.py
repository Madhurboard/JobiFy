def test_resume_info_and_404(owner_client, settings):
    assert owner_client.get("/api/resume").status_code == 404
    settings.resume_path.parent.mkdir(parents=True, exist_ok=True)
    settings.resume_path.write_bytes(b"%PDF-1.4 hello")
    r = owner_client.get("/api/resume")
    assert r.status_code == 200
    body = r.json()
    assert body["name"] == settings.resume_path.name and body["size_bytes"] == 14
    assert body["modified_at"]


def test_resume_owner_only(client):
    assert client.get("/api/resume").status_code in (401, 403)


def test_resume_upload_replaces_the_file(owner_client, settings):
    pdf = b"%PDF-1.7 new resume"
    r = owner_client.put("/api/resume", content=pdf, headers={"content-type": "application/pdf"})
    assert r.status_code == 200
    assert r.json()["size_bytes"] == len(pdf)
    assert settings.resume_path.read_bytes() == pdf
    assert owner_client.get("/api/resume").json()["size_bytes"] == len(pdf)


def test_resume_upload_rejects_non_pdf_and_oversize(owner_client, settings):
    r = owner_client.put("/api/resume", content=b"just text")
    assert r.status_code == 415
    r = owner_client.put("/api/resume", content=b"%PDF-" + b"0" * (10 * 1024 * 1024))
    assert r.status_code == 413
    assert not settings.resume_path.is_file()


def test_resume_upload_owner_only(client):
    assert client.put("/api/resume", content=b"%PDF-1.4").status_code in (401, 403)
