"""Small, offline scoping vocabulary. Never use the English gloss as evidence."""

import re
from schemas import CandidateDecision

LOCAL = re.compile(
    r"[\u0900-\u097f]|\b(hum|ham|aap|bhejenge|chahiye|chahie|cha[h]?iye|karna|karo|kardo|kar do|nahi|nahin|nhi|mat|bhi|hume|hame|humko|chahiy[e]n|mujhe|hamari|jaldi|shayd|shayad|baad mein|denge|dunga|dungi|paanch|panch|teen|wali|banao|banana|rakho|ka|ki|ke|hai|wala|jodo|jod do|kijiye)\b",
    re.I,
)
NEG = re.compile(
    r"नहीं|नही|मत |बिना|हटाओ|\b(nahi|nahin|nhi|mat|bina|hatao|no|without|remove|exclude|don't|not)\b",
    re.I,
)
MAYBE = re.compile(
    r"शायद|बाद में|सकते|संभव|अगर|हो सकता|(?<!\S)या |\?|\b(shayad|shayd|baad me[in]*|sakte|agar|maybe|later|optional|possibly|might|could|if|or)\b",
    re.I,
)
FEATURES = [
    (r"(?:stock|inventory) tracking|स्टॉक ट्रैकिंग", "Stock tracking"),
    (r"admin panel|एडमिन पैनल", "Admin panel"),
    (r"shopping cart|शॉपिंग कार्ट", "Shopping cart"),
    (r"contact form|संपर्क फॉर्म|कॉन्टैक्ट फॉर्म", "Contact form"),
    (r"मोबाइल ऐप", "Mobile app"),
    (r"लाइव चैट", "Live chat / chatbot"),
    (r"product catalog(?:ue)?|उत्पाद सूची", "Product catalogue"),
    (r"coupon[s]?|discount codes?|कूपन", "Discount codes"),
    (r"whatsapp integration|व्हाट्सएप इंटीग्रेशन", "WhatsApp integration"),
    (r"photo gallery|फोटो गैलरी", "Photo gallery"),
    (r"search bar|सर्च बार", "Search bar"),
]
SOFTWARE = [
    (r"login|sign up|लॉगिन", "Authentication & user roles"),
    (r"dashboard|डैशबोर्ड", "Dashboard"),
    (r"notifications?|नोटिफिकेशन", "Notifications"),
    (r"reports?|रिपोर्ट", "Reporting & export"),
]
NUMS = [
    "एक|ek",
    "दो|do",
    "तीन|teen",
    "चार|chaar|char",
    "पांच|पाँच|paanch|panch",
    "छह|छः|chhe",
    "सात|saat",
    "आठ|aath",
    "नौ|nau",
    "दस|das",
    "ग्यारह|gyarah",
    "बारह|barah",
    "तेरह|terah",
    "चौदह|chaudah",
    "पंद्रह|pandrah",
    "सोलह|solah",
    "सत्रह|satrah",
    "अठारह|atharah",
    "उन्नीस|unnis",
    "बीस|bees",
]
MONTHS = (
    "जनवरी फरवरी मार्च अप्रैल मई जून जुलाई अगस्त सितंबर अक्टूबर नवंबर दिसंबर".split()
)
EN_MONTHS = "January February March April May June July August September October November December".split()


def gloss(raw):
    s = raw.lower().translate(str.maketrans("०१२३४५६७८९", "0123456789"))
    for n, token in enumerate(NUMS, 1):
        s = re.sub(r"(?<!\w)(?:" + token + r")(?=[ -]*(?:पेज|पृष्ठ|pages?))", str(n), s)
    s = re.sub(r"(\d+)[ -]*(?:पेजों?|पेज|पृष्ठों?|पृष्ठ|pages?\b)", r"\1 pages", s)

    # Preserve the amount without assuming INR if no currency was stated.
    def scale(m):
        from decimal import Decimal

        value = Decimal(m[1]) * (100000 if m[2].startswith(("l", "ल")) else 1000)
        return str(int(value))

    s = re.sub(
        r"(?<![\d.])(\d{1,8}(?:\.\d{1,2})?)\s*(हज़ार|हजार|लाख|hazar|hazaar|lakh|lac)(?!\w)",
        scale,
        s,
    )
    s = re.sub(r"(बजट|budget)\s*(?:hai|है|is|का|of|:)?\s*(?=\d)", "budget is ", s)
    for h, e in zip(MONTHS, EN_MONTHS):
        s = s.replace(h, e)
    for h, e in [
        ("वेबसाइट", "website"),
        ("लॉन्च", "launch"),
        ("बजट", "budget"),
        ("मॉडर्न", "modern"),
        ("आधुनिक", "modern"),
        ("बुकिंग", "booking"),
        ("ब्लॉग", "blog"),
        ("फॉर्म", "form"),
        ("टेबल", "table"),
        ("जल्दी", "soon"),
    ]:
        s = s.replace(h, e)
    s = re.sub(
        r"online payments?|ऑनलाइन (?:पेमेंट|भुगतान)|भुगतान|पेमेंट", "online payments", s
    )
    s = re.sub(r"मेन्यू|मेनू|\bmenu\b", "a menu", s)
    s = re.sub(r"\bjaldi\b", "soon", s)
    s = re.sub(r"booking (?:ka )?form", "booking request form", s)
    s = re.sub(r"(\d[\d,]*)\s*(?:रुपये|रुपए|rupaye|rupees|rs\b)", r"₹\1", s)
    if (
        re.search(r"content|text|कंटेंट|सामग्री", s)
        and re.search(
            r"\b(hum|main|mai)\b|हम|मैं|दूंगा|दूंगी|दूँगा|दूँगी|dunga|dungi", s
        )
        and re.search(
            r"देंगे|दूंगा|दूँगा|दूंगी|दूँगी|लिखेंगे|\b(denge|dunga|dungi|likhenge)\b", s
        )
    ):
        s += ". We will provide the content"
    if (
        re.search(r"content|text|कंटेंट|सामग्री", s)
        and re.search(r"\b(aap|tum)\b|आप", s)
        and re.search(r"लिख|लाओ|लाना|likh|provide", s)
    ):
        s += ". You will write the content"
    if re.search(r"लगभग|करीब|lagbhag|kareeb", s):
        s = "around " + s
    return s


# Match a whole commitment, so "photos hum denge" cannot be inferred
# from "photos hum denge if approved" or from the subject of another task.
_PHOTO = r"(?:photos?|images?|pictures?|pics?|tasveere?in|फोटो(?:ज़|ज)?|फ़ोटो|तस्वीरें|तस्वीर)"
_COPY = r"(?:content|text|copy|कंटेंट|सामग्री)"
_ASSET = rf"(?:{_PHOTO}|{_COPY})"
_ASSETS = rf"(?:final )?{_ASSET}(?: (?:aur|and|और) {_ASSET})?"
_CLIENT = r"(?:hum|ham|mai|main|हम|मैं)"
_SEND = r"(?:(?:share|provide|send|शेयर) (?:kar |कर )?)?(?:de denge|denge|dunga|dungi|bhejenge|bhej dunga|bhej dungi|bhej denge|देंगे|दे देंगे|दूँगा|दूंगा|दूँगी|दूंगी|भेजेंगे|भेज देंगे)"
_SUPPLIER = r"(?:aap|tum|आप|तुम)"
_REQUEST = r"(?:(?:provide|share|source|शेयर) (?:karo|karna|kijiye|करें|करना)|dena|dijiye|de do|दें|दीजिए|देना)"


def _owners(raw):
    phrase = " ".join(raw.casefold().rstrip(".।!").split())
    if re.fullmatch(rf"(?:{_ASSETS} {_CLIENT}|{_CLIENT} {_ASSETS}) {_SEND}", phrase):
        actor = "Client"
    elif re.fullmatch(rf"(?:{_ASSETS} {_SUPPLIER}|{_SUPPLIER} {_ASSETS}) {_REQUEST}", phrase):
        actor = "Developer"
    else:
        return []
    return [
        CandidateDecision(
            category=f"content_{kind}_owner",
            title=kind.capitalize() + " content owner",
            summary=f"{actor} will provide the {noun}",
            proposed_status="Confirmed", evidence_quote=raw,
            origin="rules", is_concrete=True,
        )
        for pattern, kind, noun in [(_PHOTO, "photo", "photos"), (_COPY, "text", "text")]
        if re.search(rf"(?<!\w){pattern}(?!\w)", phrase)
    ]


def _phrases(chunks, local):
    for chunk in chunks:
        for sentence in re.split(r"(?<=[।!?;])\s*|(?<=\.)(?!\d)\s*|\n+", chunk):
            # Keep the condition in the evidence on either side of a comma.
            if (local and "," in sentence and MAYBE.search(sentence)
                    and re.search(_ASSET, sentence, re.I)):
                yield sentence
            else:
                yield from re.split(r"(?<!\d),|,(?!\d)", sentence)


def extract(text, project_type, include_missing_defaults, engine):
    local = bool(
        LOCAL.search(text) or re.search(r"\b(?:hazar|hazaar|lakh|lac)\b", text, re.I)
    )
    # Split opposing commitments before matching feature names or negations.
    split = r"\s+(?:but|however|lekin|लेकिन)\s+|\s+(?:and|aur|और)\s+(?=(?:no\b|without\b|remove\b|exclude\b|don't\b|add\b|include\b|मत ))"
    split += r"|(?<=chahiye)\s+aur\s+|(?<=चाहिए)\s+और\s+"
    chunks = re.split(split, text, flags=re.I)
    # Split complete English statements so an earlier match cannot hide an
    # incompatible later price, exclusion or deadline. Keep the original slices.
    if not local:
        chunks = [
            sentence
            for chunk in chunks
            for sentence in re.split(r"(?<=[.!?;])\s+|\n+", chunk)
            if sentence.strip()
        ]

    result = (
        []
        if local
        else [
            item
            for chunk in chunks
            if len(chunk) <= 600
            for item in engine(chunk, project_type, False)
        ]
    )
    # A request verb can govern a comma-separated list. Keep the whole list
    # as evidence only when no item changes polarity.
    lists = [
        chunk
        for chunk in chunks
        if "," in chunk
        and len(chunk) <= 600
        and not NEG.search(chunk)
        and not MAYBE.search(chunk)
        and re.search(r"\b(add|need|want|include|build|require)\b", chunk, re.I)
    ]
    for phrase in _phrases(chunks, local):
        raw = phrase.strip()
        if not raw or len(raw) > 600:
            continue
        neg = bool(NEG.search(raw))
        list_quote = next((line for line in lists if raw in line), None)
        uncertain = bool(
            MAYBE.search(raw) or re.search(r"लगभग|करीब|lagbhag|kareeb", raw, re.I)
        )
        if local:
            # Keep shared subjects intact, including "photos aur content hum denge".
            owners = _owners(raw)
            if owners:
                result.extend(owners)
                continue
            parts = re.split(r"\s+(?:और|लेकिन|aur|lekin|but)\s+", raw, flags=re.I)
            for part in parts:
                if not part:
                    continue
                owners = _owners(part)
                if owners and not uncertain:
                    result.extend(owners)
                    continue
                s = re.sub(r"फ़?ोटो(?:ज़|ज)?|तस्वीरें|तस्वीर", "photos", gloss(part))
                if len(s) > 580:
                    continue
                negative = bool(NEG.search(part))
                if negative:
                    s = "no " + s.replace("a menu", "menu")
                for item in engine(s, project_type, False):
                    item.evidence_quote = part
                    if uncertain or (
                        negative
                        and item.category
                        not in {
                            "online_payments",
                            "booking_method",
                            "menu_capability",
                            "future_optional",
                            "core_capabilities",
                        }
                    ):
                        item.proposed_status = "Unclear"
                        item.summary = item.title + " needs confirmation"
                    elif negative:
                        item.proposed_status = "Confirmed exclusion"
                        item.summary = "Excluded: " + item.title.lower()
                    elif (
                        item.category == "content_text_owner"
                        and "We will provide the content" in s
                    ):
                        item.summary = "Client will provide the text"
                    elif (
                        item.category == "content_text_owner"
                        and "You will write the content" in s
                    ):
                        item.summary = "Developer will provide the text"
                    result.append(item)
        for pattern, title in FEATURES + (
            SOFTWARE if project_type == "website" or local else []
        ):
            if not re.search(r"(?<!\w)(?:" + pattern + r")(?!\w)", raw, re.I):
                continue
            mixed = neg and re.search(r"\band\b|\baur\b|और|लेकिन|\bbut\b", raw, re.I)
            tentative = (
                uncertain
                or mixed
                or not (
                    neg
                    or list_quote
                    or re.search(
                        r"\b(add|need|want|include|build|implement|require|provide|with|enable|chahiye|karo|jodo|chahie|banao)\b|चाहिए|जोड़|बना|रख",
                        raw,
                        re.I,
                    )
                )
            )
            if tentative and not uncertain and not mixed and not local:
                # Only recognise explicit standalone requests in the extended vocabulary.
                continue
            status = (
                "Unclear"
                if tentative
                else "Confirmed exclusion" if neg else "Confirmed"
            )
            result.append(
                CandidateDecision(
                    category="core_capabilities",
                    title=title,
                    summary=(
                        title + " needs confirmation"
                        if tentative
                        else ("Excluded: " if neg else "") + title
                    ),
                    proposed_status=status,
                    evidence_quote=list_quote or raw,
                    is_concrete=not tentative,
                )
            )
    from rule_engine import _NUMBER_ALT, _parse_page_number

    normal = gloss(text) if local else text
    totals = {
        _parse_page_number(n)
        for n in re.findall(rf"\b({_NUMBER_ALT})[ -]+pages?\b", normal, re.I)
    }
    # Repeated totals in a single clause are separate claims too.
    for kind, title, pattern in [
        ("budget", "Budget", r"(?:budget\s+(?:is|of)\s+|[₹$£€]\s*)\d[\d,.]*\d"),
        (
            "revisions",
            "Revision rounds",
            rf"\b(?:{_NUMBER_ALT})\s+(?:revisions?|rounds? of revisions?)\b",
        ),
    ]:
        claims = set(re.findall(pattern, normal.lower()))
        if len(claims) > 1:
            result = [c for c in result if c.category != kind]
            result.append(
                CandidateDecision(
                    category=kind,
                    title=title,
                    summary=title
                    + " has conflicting statements. Confirm the final value.",
                    evidence_quote=text.strip()[:600],
                    proposed_status="Unclear",
                    is_critical_blocker=True,
                )
            )
    if len(totals - {None}) > 1:
        result = [item for item in result if item.category != "page_count"]
        result.append(
            CandidateDecision(
                category="page_count",
                title="Page count",
                summary="Page count has conflicting statements. Confirm the final total.",
                evidence_quote=text.strip()[:600],
                proposed_status="Unclear",
                is_critical_blocker=True,
            )
        )
    # Collapse duplicate mentions within one message conservatively.
    # Two incompatible mentions in one turn must not become a confirmed fact.
    grouped = {}
    for c in result:
        key = (
            c.category,
            (
                c.title
                if c.category in {"core_capabilities", "future_optional", "other"}
                else ""
            ),
        )
        prior = grouped.get(key)
        if (
            prior
            and c.category == "booking_method"
            and "method undecided" in (prior.summary + " " + c.summary)
        ):
            # A general mention of bookings does not contradict a specific method.
            if c.proposed_status == "Confirmed" and "method undecided" in prior.summary:
                grouped[key] = c
                continue
            if prior.proposed_status == "Confirmed" and "method undecided" in c.summary:
                continue
        if prior and (
            prior.proposed_status != c.proposed_status
            or prior.summary.lower() != c.summary.lower()
        ):
            prior.proposed_status = "Unclear"
            prior.is_critical_blocker = True
            if len(text) <= 600:
                prior.evidence_quote = text
            prior.summary = (
                prior.title + " has conflicting statements. Check the message."
            )
        elif prior is None:
            grouped[key] = c
    result = list(grouped.values())
    for item in result:
        if item.proposed_status != "Confirmed" or item.category != "content_text_owner":
            continue
        if re.search(r"\byou (?:will )?(?:write|provide)", item.evidence_quote, re.I):
            item.summary = "Developer will provide the text"
        elif re.search(
            r"\b(?:we|i)(?: will|'ll)? (?:write|provide|send)",
            item.evidence_quote,
            re.I,
        ):
            item.summary = "Client will provide the text"
    if include_missing_defaults:
        present = {c.category for c in result}
        result.extend(
            c for c in engine("", project_type, True) if c.category not in present
        )
    return result
