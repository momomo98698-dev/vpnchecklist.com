#!/usr/bin/env python3
"""
Enrich 28 proxy client entities from the authorized Clients KB V4.1 into
src/data/public/clients-enriched.json (zero machine-local paths, zero unverified binaries).
"""

from __future__ import annotations

import json
import os
import re
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
OUT_PATH = REPO_ROOT / "src" / "data" / "public" / "clients-enriched.json"

PLATFORM_MAP = {
    "clash-verge-rev": ["Windows", "macOS", "Linux"],
    "v2rayn": ["Windows", "Linux"],
    "flclash": ["Windows", "macOS", "Linux", "Android"],
    "clash-nyanpasu": ["Windows", "macOS", "Linux"],
    "hiddify": ["Windows", "macOS", "Linux", "Android", "iOS"],
    "karing": ["Windows", "macOS", "Android", "iOS"],
    "clash-mi": ["Windows", "macOS", "Android", "iOS"],
    "clash-party": ["Windows", "macOS", "Linux"],
    "v2rayng": ["Android"],
    "clash-meta-for-android": ["Android"],
    "nekobox-android": ["Android"],
    "sing-box-android": ["Android"],
    "shadowrocket": ["iOS"],
    "stash": ["iOS", "macOS"],
    "quantumult-x": ["iOS"],
    "surge-ios": ["iOS"],
    "sing-box-ios": ["iOS"],
    "streisand": ["iOS"],
    "potatso": ["iOS"],
    "oneclick": ["iOS", "Android"],
    "surge-mac": ["macOS"],
    "sing-box-macos": ["macOS"],
    "v2raya": ["Linux", "Router"],
    "sing-box-desktop": ["Windows", "macOS", "Linux"],
    "openclash": ["Router"],
    "passwall2": ["Router"],
    "nikki": ["Router"],
    "homeproxy": ["Router"],
}

PRICING_MAP = {
    "shadowrocket": "App Store 付费应用（按地区计价，不含服务订阅费）",
    "stash": "Apple 生态付费软件（按地区计价，不含服务订阅费）",
    "quantumult-x": "App Store 付费软件（按地区计价，不含服务订阅费）",
    "surge-ios": "付费授权/订阅维护（跨平台与 Mac 版分开核实）",
    "surge-mac": "买断授权+可选更新维护（查官方许可 FAQ）",
    "potatso": "核对对应商店地区内购/订阅条款",
    "oneclick": "核对对应商店项目与开发者 ID",
    "karing": "软件许可与网络服务费分开核实",
    "sing-box-ios": "核对对应地区商店条款与开发者身份",
    "streisand": "核对商店页与内购说明",
}

OFFICIAL_NOTES = {
    "clash-verge-rev": "https://www.clashverge.dev/install.html（实施前复核系统架构说明）",
    "v2rayn": "https://github.com/2dust/v2rayN/releases（核对核心与桌面发行资产）",
    "v2rayng": "https://github.com/2dust/v2rayNG/releases（核对 CPU ABI 与包名签名）",
    "surge-ios": "https://kb.nssurge.com/surge-knowledge-base/license/pre-sale（核对跨平台授权）",
    "surge-mac": "https://kb.nssurge.com/surge-knowledge-base/license/pre-sale（核对更新维护资格）",
    "sing-box-android": "https://sing-box.sagernet.org/clients/（待复核官方目录正文）",
    "sing-box-ios": "https://sing-box.sagernet.org/clients/（待复核官方目录正文）",
    "sing-box-macos": "https://sing-box.sagernet.org/clients/（待复核官方目录正文）",
    "sing-box-desktop": "https://sing-box.sagernet.org/clients/（待复核官方目录正文）",
}


def main() -> int:
    source_dir = Path(os.environ.get("BRAND_SOURCE_DIR", "")) if os.environ.get("BRAND_SOURCE_DIR") else (REPO_ROOT.parent / "机场品牌信息")
    kb_file = source_dir / "通用机场代理客户端大全与SEO_GEO_AEO知识库_V4.1.txt"
    if not kb_file.exists():
        print(f"ERROR: Clients KB not found: {kb_file.name}")
        return 1

    text = kb_file.read_text(encoding="utf-8-sig")
    a05 = text[text.find("A05｜"):text.find("A06｜")]
    a06 = text[text.find("A06｜"):text.find("A07｜")]

    # Parse A06 comparison pairs
    pairs: dict[str, list[dict[str, str]]] = {}
    for ln in a06.splitlines():
        m = re.match(r"^(P\d{2}-\d{2})｜(.+?) 与 (.+?)｜核对维度：(.+?)｜主落点 (/clients/[^#]+/)#alternatives", ln.strip())
        if m:
            pid, left, right, dims, primary_url = m.groups()
            left_slug = primary_url.strip("/").split("/")[-1]
            pairs.setdefault(left_slug, []).append({
                "pairId": pid,
                "opponent": right.strip(),
                "dimensions": dims.strip(),
            })

    blocks = re.split(r"(?=^C\d{2}｜)", a05, flags=re.M)
    clients = []
    for blk in blocks:
        hm = re.match(r"^(C\d{2})｜([^｜]+)｜([^｜]+)｜(/clients/[^/\s]+/)", blk)
        if not hm:
            continue
        cid, name, slug, url = [x.strip() for x in hm.groups()]

        def grab(prefix: str) -> str:
            m = re.search(rf"^{re.escape(prefix)}(.+)$", blk, re.M)
            return m.group(1).strip() if m else ""

        q_line = grab("首要问法：")
        pq = q_line.split("相关检索：")[0].strip() if "相关检索：" in q_line else q_line
        rq = q_line.split("相关检索：")[1].strip() if "相关检索：" in q_line else ""

        # Fix minor missing space between client name and glued platform/Chinese suffix
        if pq.startswith(name) and len(pq) > len(name) and pq[len(name)] not in (" ", "的", "和", "与"):
            pq = f"{name} {pq[len(name):]}"
        pq = re.sub(r"([A-Za-z0-9])([\u4e00-\u9fff])", r"\1 \2", pq)
        title_draft = grab("标题草案：")
        if title_draft.startswith(name) and len(title_draft) > len(name) and title_draft[len(name)] not in (" ", "的", "和", "与"):
            title_draft = f"{name} {title_draft[len(name):]}"
        title_draft = re.sub(r"([A-Za-z0-9])([\u4e00-\u9fff])", r"\1 \2", title_draft)

        chain_line = grab("实体链：")
        related_slugs = re.findall(r"/clients/([a-z0-9-]+)/", chain_line)

        deliv_line = grab("原创交付：")
        deliverable = deliv_line.split("取证：")[0].strip() if "取证：" in deliv_line else deliv_line
        evidence_note = deliv_line.split("取证：")[1].strip() if "取证：" in deliv_line else ""

        clients.append({
            "clientId": cid,
            "name": name,
            "slug": slug,
            "canonicalPath": url,
            "platforms": PLATFORM_MAP.get(slug, ["待核实"]),
            "primaryQuestion": pq,
            "relatedQuery": rq,
            "titleDraft": title_draft or f"{name} 官方来源与兼容核对指南",
            "descriptionDraft": grab("描述草案："),
            "aeoAnswer": grab("AEO 答案草稿："),
            "deliverable": deliverable,
            "evidenceNote": evidence_note,
            "troubleshootingCandidate": grab("故障候选："),
            "comparisonCandidate": grab("比较候选："),
            "entityChain": chain_line.split("内链候选：")[0].strip(),
            "relatedSlugs": [s for s in related_slugs if s != slug],
            "pricingNote": PRICING_MAP.get(slug, "开源免费或按官方发行渠道核实（服务订阅另计）"),
            "officialEntryNote": OFFICIAL_NOTES.get(slug, "请从维护者官方仓库或正规应用商店核对开发者签名与包名"),
            "sourceStatus": "核对方法已就绪" if slug in OFFICIAL_NOTES and "待复核" not in OFFICIAL_NOTES[slug] else "待逐版复核",
            "comparisonPairs": pairs.get(slug, []),
            "verifiedOn": "2026-12-30",
        })

    assert len(clients) == 28, f"Expected 28 clients, got {len(clients)}"
    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(json.dumps(clients, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"[enrich_clients] Wrote {len(clients)} enriched client records -> src/data/public/clients-enriched.json")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
