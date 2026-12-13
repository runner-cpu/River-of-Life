"""Check the project PDF and record a reviewed copy for the existing package gate.

Run without arguments to inspect the output. After visual review, pass the PDF
SHA-256 with --record-reviewed to copy that exact document and record its hashes.
The package command separately validates the site digest and browser inventory.
"""
import argparse
from collections import Counter
from datetime import date, datetime, timezone
from hashlib import sha256
import json
from pathlib import Path
import re
import unicodedata

import fitz

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / 'docs/project-introduction.md'
PDF = ROOT / 'output/pdf/life-museum-project-introduction.pdf'
MIRROR = ROOT / 'docs/project-introduction.pdf'
EVIDENCE = ROOT / 'evidence/project-document-verification.json'


def require(condition, detail):
    if not condition:
        raise ValueError(detail)


def normalized(value):
    # Compare wording while ignoring wrapping, whitespace and typography.
    return ''.join(c for c in unicodedata.normalize('NFKC', value) if c.isalnum())


def fragments(markdown):
    for line in markdown.splitlines():
        for cell in line.strip().strip('|').split('|'):
            label = re.sub(r'!?\[([^\]]+)\]\([^)]+\)', r'\1', cell)
            if normalized(label):
                yield normalized(label)


def verify(document, markdown, mapping):
    parts = re.split(r'^## (.+?)\s*$', markdown, flags=re.M)
    headings = parts[1::2]
    require(len(headings) == 24 and headings == list(mapping), 'Section list differs from the source')
    require(document.get_toc() == [[1, title, page] for title, page in mapping.items()],
            'Section bookmarks differ from the generated page map')
    pages = list(mapping.values())
    require(pages[0] == 3 and pages[-1] <= len(document) and pages == sorted(set(pages)),
            'Invalid section start pages')
    contents = document[1].get_links()
    # PyMuPDF may expose Fit destinations as named (1-based) or GoTo (0-based).
    destinations = [link['page'] + 1 if link['kind'] == fitz.LINK_GOTO else int(link['page'])
                    for link in contents]
    require(destinations == [number for number in pages for _ in range(2)],
            'Contents links do not match the section titles and page numbers')
    urls = Counter(link['uri'] for page in document for link in page.get_links() if 'uri' in link)
    expected = Counter(re.findall(r'\]\((https?://[^\s)]+)\)', markdown))
    expected.update(['https://runner-cpu.github.io/River-of-Life/', 'https://github.com/runner-cpu/River-of-Life'])
    require(urls == expected, 'External link targets differ from the cover or Markdown')
    texts = []
    for page in document:
        blocks = page.get_text('blocks')
        require(all(page.rect.contains(fitz.Rect(*b[:4])) for b in blocks),
                f'Text or image outside page {page.number + 1}')
        text = ''.join(b[4] for b in blocks if b[1] > 43 and b[3] < page.rect.height - 37)
        require(normalized(text) and '\ufffd' not in text and '](' not in text,
                f'Empty page, unreadable character or unresolved link on page {page.number + 1}')
        texts.append(normalized(text))
    count = 0
    for i, (title, body) in enumerate(zip(headings, parts[2::2])):
        section = ''.join(texts[pages[i]-1:pages[i+1]-1 if i+1 < len(pages) else len(texts)])
        require(section.startswith(normalized(title)), f'Wrong destination for {title}')
        for part in fragments(body):
            require(part in section, f'Missing text in {title}: {part[:60]}')
            count += 1
    figures = re.findall(r'^!\[.*?\]\((.+?)\)$', markdown, re.M)
    screenshots = sum(not ref.endswith('.svg') for ref in figures)
    require(sum(len(page.get_image_info()) for page in document) == screenshots,
            'Embedded screenshot count differs from the editable source')
    fonts = {f[0] for page in document for f in page.get_fonts() if 'NotoSansSC' in f[3]}
    require(fonts and all(document.extract_font(xref)[-1] for xref in fonts), 'Chinese fonts are not embedded')
    return {'pages': len(document), 'sections': len(headings), 'sectionPages': mapping,
            'contentsLinks': len(destinations), 'externalLinks': dict(urls),
            'normalizedSourceFragmentsMatched': count, 'screenshots': screenshots,
            'embeddedChineseFontSubsets': len(fonts), 'pageBoundsChecked': True,
            'textCheck': 'NFKC alphanumeric match per section for each body paragraph, caption and table cell. Layout and scientific accuracy require separate review.'}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--record-reviewed', metavar='PDF_SHA256', help='Record the visually reviewed PDF with this digest')
    args = parser.parse_args()
    pdf_bytes, source_bytes = PDF.read_bytes(), SOURCE.read_bytes()
    source = source_bytes.decode('utf-8')
    revision = date.fromisoformat(re.search(r'^\*\*修订日期 (\d{4}-\d{2}-\d{2})\*\*$', source, re.M)[1])
    mapping = json.loads((PDF.parent / 'project-document-pages.json').read_text(encoding='utf-8'))
    release = json.loads((ROOT / 'evidence/build-verification.json').read_text(encoding='utf-8'))['releaseContentSha256']
    require(re.fullmatch('[a-f0-9]{64}', release) and release in source, 'Markdown does not identify the verified build')
    with fitz.open(stream=pdf_bytes, filetype='pdf') as document:
        checks = verify(document, source, mapping)
    digest = sha256(pdf_bytes).hexdigest()
    print(f"{checks['pages']} pages, {checks['sections']} bookmarks, {checks['contentsLinks']} contents links, "
          f"{checks['normalizedSourceFragmentsMatched']} text fragments. PDF SHA-256 {digest}")
    if args.record_reviewed is None:
        return
    require(args.record_reviewed == digest, 'PDF differs from the reviewed copy')
    MIRROR.write_bytes(pdf_bytes)
    require(MIRROR.read_bytes() == pdf_bytes, 'Repository PDF differs from the reviewed output')
    record = {**checks, 'document': PDF.relative_to(ROOT).as_posix(), 'source': SOURCE.relative_to(ROOT).as_posix(),
              'repositoryDocument': MIRROR.relative_to(ROOT).as_posix(), 'revisionDate': revision.isoformat(),
              'checkedAt': datetime.now(timezone.utc).isoformat(), 'pdfBytes': len(pdf_bytes),
              'sourceSha256': sha256(source_bytes).hexdigest(), 'pdfSha256': digest, 'mirrorIdentical': True,
              'releaseContentSha256': release}
    EVIDENCE.write_text(json.dumps(record, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(f'Recorded {EVIDENCE}')


if __name__ == '__main__':
    main()
