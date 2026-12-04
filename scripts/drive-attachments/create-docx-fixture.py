"""Create a 32 KiB Office ZIP test fixture; never read a user's document."""
from io import BytesIO
from pathlib import Path
from zipfile import ZIP_STORED, ZipFile

parts = {
    "[Content_Types].xml": '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
    "_rels/.rels": '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
    "word/document.xml": '<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Dokumen sintetis uji lampiran. Bukan data pengguna.</w:t></w:r></w:p></w:body></w:document>',
}


def package(padding):
    output = BytesIO()
    with ZipFile(output, "w", compression=ZIP_STORED) as archive:
        for name, value in parts.items():
            archive.writestr(name, value)
        archive.writestr("synthetic-padding.bin", b"x" * padding)
    return output.getvalue()


fixture = package(32768 - len(package(0)))
assert len(fixture) == 32768
target = Path("build/drive-attachments/docx-failure/synthetic-uji.docx")
target.parent.mkdir(parents=True, exist_ok=True)
target.write_bytes(fixture)
print("Created synthetic DOCX fixture: 32768 bytes; no user document read.")
