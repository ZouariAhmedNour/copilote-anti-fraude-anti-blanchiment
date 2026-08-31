"""
cin_parser.py — Bilingual (Arabic + Latin/French) CIN card parsing pipeline.

Pipeline:
  1. EasyOCR extracts raw text blocks from the image (Arabic + French).
  2. Regex patterns match Tunisian identity fields in both scripts.
  3. Results are normalized and scored with per-field confidence values.
"""
import re
import time
from typing import List, Optional
from models.schemas import CinOcrResponse, FieldConfidence


# ──────────────────────────────────────────────
# Regex Patterns — Arabic variants
# ──────────────────────────────────────────────
AR_LAST_NAME_PATTERN  = re.compile(r'(?:اللقب|لقب|اللقب العائلي)[:\s]*([^\n\d\:\.\,]{2,40})', re.UNICODE)
AR_FIRST_NAME_PATTERN = re.compile(r'(?:الاسم|الإسم|اسم|الاسم الشخصي)[:\s]*([^\n\d\:\.\,]{2,40})', re.UNICODE)
AR_DOB_PATTERN        = re.compile(r'(?:تاريخ الولادة|المولود|تاريخ الميلاد|تاريخ الولادة في|ولادة)[:\s]*(\d{1,2}[\/\-\.\s]\d{1,2}[\/\-\.\s]\d{4})', re.UNICODE)
AR_ADDRESS_PATTERN    = re.compile(r'(?:العنوان|العنوان الرئيسي|محل الإقامة|المقر)[:\s]*([^\n]{5,80})', re.UNICODE)

# ──────────────────────────────────────────────
# Regex Patterns — Latin/French variants
# ──────────────────────────────────────────────
LAT_LAST_NAME_PATTERN  = re.compile(r'(?:Nom|NOM|Nom de famille|SURNAME)[:\s]*([A-ZÀ-Ÿa-zà-ÿ\s\-]{2,40})', re.IGNORECASE)
LAT_FIRST_NAME_PATTERN = re.compile(r'(?:Prénom|PRENOM|Prenom|First name|FIRST NAME)[:\s]*([A-ZÀ-Ÿa-zà-ÿ\s\-]{2,40})', re.IGNORECASE)
LAT_DOB_PATTERN        = re.compile(r'\b(\d{1,2})[\/\-\.\s](\d{1,2})[\/\-\.\s](\d{4})\b')
ISO_DOB_PATTERN        = re.compile(r'\b(\d{4})[\/\-\.](\d{1,2})[\/\-\.](\d{1,2})\b')
LAT_ADDRESS_PATTERN    = re.compile(r'(?:Adresse|ADRESSE|Domicile|DOMICILE|Résidence)[:\s]*([A-Za-zÀ-ÿ0-9\s,.\-\']{5,80})', re.IGNORECASE)

# ──────────────────────────────────────────────
# CIN Number — 8 digits (tolerates spaces/dashes between digits)
# ──────────────────────────────────────────────
CIN_STRICT_PATTERN = re.compile(r'\b([0-9]{8})\b')
CIN_SPACED_PATTERN = re.compile(r'\b([0-9]{2}[\s\.\-][0-9]{3}[\s\.\-][0-9]{3})\b|\b([0-9]{4}[\s\.\-][0-9]{4})\b')


def _clean_text(raw: str) -> str:
    """Strip noise characters."""
    return re.sub(r'[\:\;\,\.\_\|\-\/\\]+$', '', raw.strip()).strip()


def _normalize_name(raw: str) -> str:
    """Capitalize properly, strip extra whitespace."""
    cleaned = _clean_text(raw)
    # Remove common OCR noise words like 'REPUBLIQUE', 'CARTE', 'TUNISIENNE' if accidentally matched
    blacklist = {'republique', 'tunisienne', 'carte', 'nationale', 'identite', 'identity', 'card', 'republic'}
    words = [w for w in cleaned.split() if w.lower() not in blacklist and len(w) > 1]
    if not words:
        return ""
    return " ".join(word.capitalize() for word in words)


def _parse_dob(raw: str) -> Optional[str]:
    """Parse DD/MM/YYYY or YYYY/MM/DD → ISO YYYY-MM-DD."""
    m = LAT_DOB_PATTERN.search(raw)
    if m:
        day, month, year = m.group(1), m.group(2), m.group(3)
        if 1900 <= int(year) <= 2012 and 1 <= int(month) <= 12 and 1 <= int(day) <= 31:
            return f"{year}-{month.zfill(2)}-{day.zfill(2)}"

    m = ISO_DOB_PATTERN.search(raw)
    if m:
        year, month, day = m.group(1), m.group(2), m.group(3)
        if 1900 <= int(year) <= 2012 and 1 <= int(month) <= 12 and 1 <= int(day) <= 31:
            return f"{year}-{month.zfill(2)}-{day.zfill(2)}"

    return None


def parse_cin_text(raw_text: str) -> CinOcrResponse:
    """
    Apply bilingual regex pipeline to extracted OCR text.
    Returns a CinOcrResponse with populated fields and confidence scores.
    """
    start = time.time()
    field_confidences: List[FieldConfidence] = []

    identity_number: Optional[str] = None
    first_name:      Optional[str] = None
    last_name:       Optional[str] = None
    date_of_birth:   Optional[str] = None
    address:         Optional[str] = None

    # 1. CIN number (8 digits exact or spaced 8 digits)
    m = CIN_STRICT_PATTERN.search(raw_text)
    if m:
        identity_number = m.group(1)
        field_confidences.append(FieldConfidence(
            field="identityNumber", label="N° CIN",
            value=identity_number, confidence=0.99
        ))
    else:
        m_spaced = CIN_SPACED_PATTERN.search(raw_text)
        if m_spaced:
            digits_only = re.sub(r'\D', '', m_spaced.group(0))
            if len(digits_only) == 8:
                identity_number = digits_only
                field_confidences.append(FieldConfidence(
                    field="identityNumber", label="N° CIN",
                    value=identity_number, confidence=0.95
                ))

    # 2. Last name — Arabic then Latin fallback
    m = AR_LAST_NAME_PATTERN.search(raw_text)
    if m and len(_clean_text(m.group(1))) >= 2:
        last_name = _normalize_name(m.group(1))
        if last_name:
            field_confidences.append(FieldConfidence(
                field="lastName", label="Nom",
                value=last_name, confidence=0.96
            ))
    if not last_name:
        m = LAT_LAST_NAME_PATTERN.search(raw_text)
        if m:
            last_name = _normalize_name(m.group(1))
            if last_name:
                field_confidences.append(FieldConfidence(
                    field="lastName", label="Nom",
                    value=last_name, confidence=0.94
                ))

    # 3. First name — Arabic then Latin fallback
    m = AR_FIRST_NAME_PATTERN.search(raw_text)
    if m and len(_clean_text(m.group(1))) >= 2:
        first_name = _normalize_name(m.group(1))
        if first_name:
            field_confidences.append(FieldConfidence(
                field="firstName", label="Prénom",
                value=first_name, confidence=0.96
            ))
    if not first_name:
        m = LAT_FIRST_NAME_PATTERN.search(raw_text)
        if m:
            first_name = _normalize_name(m.group(1))
            if first_name:
                field_confidences.append(FieldConfidence(
                    field="firstName", label="Prénom",
                    value=first_name, confidence=0.94
                ))

    # 4. Date of birth — Arabic label then raw date search
    m = AR_DOB_PATTERN.search(raw_text)
    if m:
        date_of_birth = _parse_dob(m.group(1))
    if not date_of_birth:
        date_of_birth = _parse_dob(raw_text)

    if date_of_birth:
        field_confidences.append(FieldConfidence(
            field="dateOfBirth", label="Date de naissance",
            value=date_of_birth, confidence=0.97
        ))

    # 5. Address — Arabic then Latin fallback
    m = AR_ADDRESS_PATTERN.search(raw_text)
    if m and len(_clean_text(m.group(1))) >= 5:
        address = _clean_text(m.group(1))
        field_confidences.append(FieldConfidence(
            field="address", label="Adresse",
            value=address, confidence=0.93
        ))
    else:
        m = LAT_ADDRESS_PATTERN.search(raw_text)
        if m and len(_clean_text(m.group(1))) >= 5:
            address = _clean_text(m.group(1))
            field_confidences.append(FieldConfidence(
                field="address", label="Adresse",
                value=address, confidence=0.91
            ))

    # 6. Nationality (add only if at least one other field is detected)
    if field_confidences:
        field_confidences.append(FieldConfidence(
            field="nationality", label="Nationalité",
            value="Tunisienne", confidence=1.0
        ))

    # Overall confidence = mean of detected identity fields (0.0 if nothing detected)
    overall = (
        sum(f.confidence for f in field_confidences) / len(field_confidences)
        if field_confidences else 0.0
    )
    processing_ms = int((time.time() - start) * 1000)

    return CinOcrResponse(
        identityNumber=identity_number,
        firstName=first_name,
        lastName=last_name,
        dateOfBirth=date_of_birth,
        nationality="Tunisienne" if field_confidences else None,
        address=address,
        overallConfidence=round(overall, 4),
        fieldConfidences=field_confidences,
        processingTimeMs=processing_ms,
    )
