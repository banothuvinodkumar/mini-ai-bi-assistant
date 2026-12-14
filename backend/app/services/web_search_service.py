import re
import xml.etree.ElementTree as ET
from typing import List, Tuple
import httpx

from app.schemas.assistant import AssistantCitation

_HEADERS = {"User-Agent": "CareerMatchAI/1.0"}
_HTTP_TIMEOUT = 4.5

_WEATHER_KEYWORDS = ("weather", "temperature", "forecast", "rain", "humidity", "wind")
_REALTIME_KEYWORDS = (
    "latest", "news", "headline", "headlines", "current", "currently",
    "today's", "right now", "who won", "winner", "score", "price",
    "stock", "bitcoin", "crypto", "exchange rate", "released", "release",
    "version", "2025", "2026", "2027", "recent", "recently", "happening",
    "trending", "update", "updates", "live", "launch", "launched",
    "schedule", "box office", "election", "ceo", "president", "upcoming",
)
_REALTIME_PHRASE_PATTERN = re.compile(
    r"\b(when\s+(is|does|will|did)|coming\s+out|release\s+date|exact\s+date|who\s+is\s+the)\b",
    re.IGNORECASE,
)
_DATE_ONLY_PATTERN = re.compile(
    r"^\s*(what('?s| is)\s+(today'?s?\s+date|the\s+date|the\s+time|time)|today'?s?\s+date)\s*[?.!]*$",
    re.IGNORECASE,
)

_WMO_CODES = {
    0: "Clear sky",
    1: "Mainly clear",
    2: "Partly cloudy",
    3: "Overcast",
    45: "Fog",
    48: "Depositing rime fog",
    51: "Light drizzle",
    53: "Moderate drizzle",
    55: "Dense drizzle",
    61: "Slight rain",
    63: "Moderate rain",
    65: "Heavy rain",
    71: "Slight snow",
    73: "Moderate snow",
    75: "Heavy snow",
    80: "Rain showers",
    81: "Moderate rain showers",
    82: "Violent rain showers",
    95: "Thunderstorm",
}


def needs_live_web_search(query: str) -> bool:
    """Returns True when the query asks for live weather, news, or recent real-time facts."""
    q = query.strip()
    if not q or _DATE_ONLY_PATTERN.match(q):
        return False
    if _REALTIME_PHRASE_PATTERN.search(q):
        return True
    q_lower = q.lower()
    if any(re.search(r"\b" + re.escape(kw) + r"\b", q_lower) for kw in _WEATHER_KEYWORDS + _REALTIME_KEYWORDS):
        return True
    return False


def _extract_location_from_weather_query(query: str) -> str:
    """Extracts a city/place name from phrases like 'weather in Bengaluru' or 'Delhi weather'."""
    match = re.search(r"\b(?:in|at|for|of)\s+([a-zA-Z\s,.-]{2,40}?)(?:\s+(?:today|now|right now|tomorrow|this week))?[?.!]*$", query, re.IGNORECASE)
    if match:
        return match.group(1).strip(" ,.?")
    cleaned = re.sub(r"\b(what|is|the|current|today'?s?|now|weather|temperature|forecast|like)\b", "", query, flags=re.IGNORECASE)
    return cleaned.strip(" ,.?")


def _fetch_weather(query: str) -> Tuple[str, List[AssistantCitation]]:
    """Fetches live weather via Open-Meteo geocoding + forecast APIs."""
    location = _extract_location_from_weather_query(query)
    if not location:
        return "", []

    with httpx.Client(headers=_HEADERS, timeout=_HTTP_TIMEOUT, follow_redirects=True) as client:
        geo_res = client.get(
            "https://geocoding-api.open-meteo.com/v1/search",
            params={"name": location, "count": 1, "language": "en", "format": "json"},
        )
        geo_res.raise_for_status()
        results = geo_res.json().get("results") or []
        if not results:
            return "", []

        place = results[0]
        lat, lon = place["latitude"], place["longitude"]
        place_label = ", ".join(p for p in [place.get("name"), place.get("admin1"), place.get("country")] if p)

        wx_res = client.get(
            "https://api.open-meteo.com/v1/forecast",
            params={
                "latitude": lat,
                "longitude": lon,
                "current": "temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m",
                "timezone": "auto",
            },
        )
        wx_res.raise_for_status()
        current = wx_res.json().get("current") or {}

    cond = _WMO_CODES.get(current.get("weather_code"), "Current conditions")
    summary = (
        f"Live Weather for {place_label} (observed {current.get('time', 'now')}): "
        f"{cond}, Temperature {current.get('temperature_2m')}°C "
        f"(feels like {current.get('apparent_temperature')}°C), "
        f"Humidity {current.get('relative_humidity_2m')}%, "
        f"Wind {current.get('wind_speed_10m')} km/h."
    )
    citation = AssistantCitation(
        id="web_weather_1",
        content=summary,
        score=1.0,
        citation=f"Live Weather · Open-Meteo · {place_label}",
    )
    return summary, [citation]


def _fetch_news_and_facts(query: str, max_items: int = 5) -> Tuple[str, List[AssistantCitation]]:
    """Fetches recent headlines/facts from Google News RSS and DuckDuckGo Instant Answer."""
    lines: List[str] = []
    citations: List[AssistantCitation] = []

    with httpx.Client(headers=_HEADERS, timeout=_HTTP_TIMEOUT, follow_redirects=True) as client:
        # 1. DuckDuckGo Instant Answer (for quick factual abstracts)
        try:
            ddg = client.get(
                "https://api.duckduckgo.com/",
                params={"q": query, "format": "json", "no_html": 1, "skip_disambig": 1},
            )
            if ddg.status_code == 200:
                data = ddg.json()
                abstract = (data.get("AbstractText") or data.get("Answer") or "").strip()
                if abstract:
                    source = data.get("AbstractSource") or "DuckDuckGo"
                    lines.append(f"- [{source}] {abstract}")
                    citations.append(AssistantCitation(
                        id="web_ddg_1",
                        content=abstract,
                        score=0.95,
                        citation=f"Live Web · {source}",
                    ))
        except Exception:
            pass

        # 2. Google News RSS (for live/recent headlines & releases)
        try:
            rss = client.get(
                "https://news.google.com/rss/search",
                params={"q": query, "hl": "en-US", "gl": "US", "ceid": "US:en"},
            )
            if rss.status_code == 200 and rss.text:
                root = ET.fromstring(rss.text)
                items = root.findall("./channel/item")[:max_items]
                for idx, item in enumerate(items, start=1):
                    title = (item.findtext("title") or "").strip()
                    pub_date = (item.findtext("pubDate") or "").strip()
                    source_el = item.find("source")
                    source_name = (source_el.text or "News").strip() if source_el is not None else "News"
                    if title:
                        entry = f"- [{source_name} | {pub_date}] {title}"
                        lines.append(entry)
                        citations.append(AssistantCitation(
                            id=f"web_news_{idx}",
                            content=title,
                            score=0.9,
                            citation=f"Live News · {source_name} · {pub_date}",
                        ))
        except Exception:
            pass

    return "\n".join(lines), citations


def fetch_live_web_context(query: str) -> Tuple[str, List[AssistantCitation]]:
    """
    Retrieves live real-time web context (weather, news, or recent facts) when needed.
    Returns (context_text, citations). Never raises on network failure.
    """
    if not needs_live_web_search(query):
        return "", []

    q_lower = query.lower()
    try:
        if any(re.search(r"\b" + re.escape(kw) + r"\b", q_lower) for kw in _WEATHER_KEYWORDS):
            wx_text, wx_citations = _fetch_weather(query)
            if wx_text:
                return wx_text, wx_citations
        return _fetch_news_and_facts(query)
    except Exception as e:
        print(f"[Assistant] Live web lookup skipped: {e}")
        return "", []

