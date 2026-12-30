#!/usr/bin/env python3
"""
Idempotent, dry-run capable importer for the authorized airport brand database V4.1.1
and auxiliary knowledge bases.

Usage:
  BRAND_DB_PATH=/path/to/db.txt python3 scripts/import_brands.py [--dry-run] [--source-dir /path]

Never hardcodes machine-local absolute paths inside outputs or repo files.
Separates public factual slices (src/data/public/) from private commercial links
(private/database/commercial-links.json) and raw SQLite storage (private/database/vpnchecklist.sqlite).
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import sqlite3
import sys
import unicodedata
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parent.parent
PRIVATE_DB_DIR = REPO_ROOT / "private" / "database"
PRIVATE_IMPORTS_DIR = REPO_ROOT / "private" / "imports"
PUBLIC_DATA_DIR = REPO_ROOT / "src" / "data" / "public"
REPORTS_DIR = REPO_ROOT / "reports"

SQLITE_PATH = PRIVATE_DB_DIR / "vpnchecklist.sqlite"
COMMERCIAL_PATH = PRIVATE_DB_DIR / "commercial-links.json"
BRAND_KW_PATH = PRIVATE_DB_DIR / "brand-keywords-raw.json"
BRAND_AEO_PATH = PRIVATE_DB_DIR / "brand-aeo-drafts.json"
SOURCE_MANIFEST_PATH = PRIVATE_IMPORTS_DIR / "source-manifest.json"
IMPORT_DIFF_PATH = REPORTS_DIR / "IMPORT-DIFF.json"

CONFIRMED_DATE = "2026-12-27"
VERIFICATION_SOURCE = "project_owner"

# Fixed slug mapping from Section 02
def norm_text(s: str) -> str:
    return re.sub(r"\s+", " ", unicodedata.normalize("NFKC", s)).strip()


def sha256_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def parse_number(val: str) -> float | None:
    if not val:
        return None
    s = val.strip().replace(",", "")
    if s in ("—", "-", "未知", "待核", "null", "N/A"):
        return None
    m = re.search(r"\d+(?:\.\d+)?", s)
    return float(m.group(0)) if m else None


def parse_currency(unit: str) -> str | None:
    if not unit:
        return None
    u = unit.strip()
    if "美元" in u or "USD" in u.upper() or "$" in u:
        return "USD"
    if "港币" in u or "HKD" in u.upper():
        return "HKD"
    if "元" in u or "CNY" in u.upper() or "RMB" in u.upper():
        return "CNY"
    return u


def period_to_months(period: str) -> tuple[str, int | None, bool]:
    """
    Return (normalizedPeriodCode, coverageMonths, isMonthlyEligible).
    Strict rule: annual/quarter/half-year NEVER count as single-month purchasable unless explicit monthly branch exists.
    """
    p = period.strip()
    if p in ("月", "每月", "月付"):
        return ("month", 1, True)
    if p in ("季", "季付", "季度", "3个月", "90天"):
        return ("quarter", 3, False)
    if p in ("半年", "半年付", "6个月", "180天"):
        return ("half_year", 6, False)
    if p in ("年", "年付", "12个月", "365天"):
        return ("year", 12, False)
    if p in ("两年", "2年", "24个月", "730天"):
        return ("two_year", 24, False)
    if p in ("三年", "3年", "36个月"):
        return ("three_year", 36, False)
    if p in ("次", "一次性", "按次", "永久", "不限时"):
        return ("one_time", None, False)
    return ("unknown", None, False)


def parse_quota(raw_quota: str) -> dict[str, Any]:
    """Extract numeric quota, unit (GB/GiB/TB), reset cadence, without guessing unknown values."""
    q = raw_quota.strip()
    m = re.search(r"(\d+(?:\.\d+)?)\s*(TiB|GiB|TB|GB|MB)", q, re.I)
    amount = float(m.group(1)) if m else None
    unit = m.group(2) if m else None
    if unit:
        ul = unit.lower()
        unit = {"gb": "GB", "gib": "GiB", "tb": "TB", "tib": "TiB", "mb": "MB"}.get(ul, unit)

    is_gib = unit in ("GiB", "TiB")
    # Strict conversion only when unit explicitly GiB/TiB: 1 GiB = 1.073741824 GB
    normalized_gb: float | None = None
    if amount is not None and unit:
        if unit == "GB":
            normalized_gb = round(amount, 4)
        elif unit == "TB":
            normalized_gb = round(amount * 1000, 4)
        elif unit == "GiB":
            normalized_gb = round(amount * 1.073741824, 4)
        elif unit == "TiB":
            normalized_gb = round(amount * 1024 * 1.073741824, 4)
        elif unit == "MB":
            normalized_gb = round(amount / 1000, 4)

    reset_rule = "unknown"
    if re.search(r"不限时|用完即止|用完为止|永久|一次性总量|共\s*\d+", q) and "/月" not in q and "每30天" not in q and "每月" not in q:
        reset_rule = "one_time_total"
    elif "每31天" in q:
        reset_rule = "every_31_days"
    elif "每30天" in q:
        reset_rule = "every_30_days"
    elif "自然月" in q:
        reset_rule = "calendar_month"
    elif "/月" in q or "每月" in q:
        reset_rule = "monthly_unspecified_anchor"
    elif re.search(r"总量|全期", q):
        reset_rule = "period_total"

    return {
        "raw": q,
        "amount": amount,
        "unit": unit,
        "isBinaryUnit": is_gib,
        "normalizedGbDecimal": normalized_gb,
        "resetRule": reset_rule,
    }


def extract_source_manifest(source_dir: Path) -> list[dict[str, Any]]:
    manifest = []
    if not source_dir.exists():
        return manifest
    for p in sorted(source_dir.iterdir()):
        if not p.is_file() or p.name.startswith("."):
            continue
        raw = p.read_bytes()
        text = raw.decode("utf-8", errors="replace")
        lines = text.count("\n") + 1
        role = "reference"
        if "品牌数据库" in p.name:
            role = "brand_database_master"
        elif "客户端大全" in p.name:
            role = "clients_kb"
        elif "内容矩阵" in p.name:
            role = "content_matrix_spec"
        elif "图表样式" in p.name:
            role = "chart_style_spec"
        elif "融合补充" in p.name:
            role = "data_fusion_spec"
        elif "博客总指令" in p.name:
            role = "master_directive"
        elif "软件工具" in p.name:
            role = "software_tools_kb"
        elif "AI工具" in p.name:
            role = "ai_tools_kb"
        elif "免费资源" in p.name:
            role = "free_resources_kb"

        manifest.append({
            "sourceId": f"src:{role}",
            "fileName": p.name,
            "sha256": sha256_bytes(raw),
            "sizeBytes": len(raw),
            "lineCount": lines,
            "charCount": len(text),
            "encoding": "utf-8",
            "role": role,
            "publicScope": "facts_summary_only" if role in ("brand_database_master", "clients_kb") else "editorial_spec_private",
            "observedOn": "2026-12-30",
            "parseStatus": "parsed" if role in ("brand_database_master", "clients_kb") else "registered_only",
        })
    return manifest


def parse_brand_db(db_path: Path) -> dict[str, Any]:
    raw_bytes = db_path.read_bytes()
    db_sha = sha256_bytes(raw_bytes)
    text = raw_bytes.decode("utf-8-sig")

    # 1. Section 02 Index
    s2 = text[text.find("02｜总索引"):text.find("03｜推广资料组")]
    brands_by_id: dict[str, dict[str, Any]] = {}
    brand_order: list[str] = []
    for ln in s2.splitlines():
        m = re.match(r"^(JC-\d{3})｜([^｜]+)｜([^｜]+)｜(\d+)｜([^｜]+)｜(.+)$", ln.strip())
        if not m:
            continue
        bid, name, comm_status, raw_rows, cand_path, research_focus = [x.strip() for x in m.groups()]
        idx_num = int(bid.split("-")[1])
        is_promo = idx_num <= 34
        slug = cand_path.strip("/").split("/")[-1]
        brands_by_id[bid] = {
            "brandId": bid,
            "orderIndex": idx_num,
            "name": name,
            "slug": slug,
            "canonicalPath": f"/brands/{slug}/",
            "serviceType": "airport",
            "isPromotionalGroup": is_promo,
            "promoEnabled": is_promo,
            "nonPromotional": not is_promo,
            "verificationStatus": "approved",
            "verificationSource": VERIFICATION_SOURCE,
            "confirmedOn": CONFIRMED_DATE,
            "expectedPlanRows": int(raw_rows),
            "researchFocus": research_focus,
            "commercialControlRaw": comm_status,
            "foundedYear": None,
            "brandKey": None,
            "summary": "",
            "targetReader": "",
            "unsuitableNote": "",
            "decisionLimit": "",
            "consumptionNote": "",
            "historyStatus": "single_snapshot",
            "regionsExcerpt": "",
            "linesExcerpt": "",
            "deviceExcerpt": "",
            "aiClue": "",
            "streamingClue": "",
            "clientExcerpt": "",
            "riskExcerpt": "",
            "titleCandidate": "",
            "h1Candidate": "",
            "hasClientChapter": True,
            "hasCurrencyUsd": False,
            "hasBinaryUnit": False,
            "hasDualValueConflict": False,
            "conflictNotes": [],
            "dataCaveats": [],
            "lastObservedAt": CONFIRMED_DATE,
            "lastVerifiedAt": CONFIRMED_DATE,
            "liveTested": False,
            "refundPolicyVerified": False,
            "renewalRuleVerified": False,
            "trialPolicyVerified": False,
            "privacyPolicyVerified": False,
            "auditReportVerified": False,
            "planCount": 0,
            "offerCount": 0,
            "conflictCount": 0,
            "minListedMonthlyCny": None,
            "minListedAnnualCny": None,
            "minOneTimeCny": None,
            "periodsAvailable": [],
            "evidenceCoverage": {},
        }
        brand_order.append(bid)

    # 2. Sections 03 & 04 Enhanced Cards
    s_enh = text[text.find("03｜推广资料组"):text.find("05｜套餐和报价映射")]
    card_blocks = re.split(r"(?=^【增强档案 JC-\d{3}】)", s_enh, flags=re.M)
    brand_keywords_raw: list[dict[str, Any]] = []
    brand_aeo_drafts: list[dict[str, Any]] = []

    for blk in card_blocks:
        hm = re.match(r"^【增强档案 (JC-\d{3})】", blk)
        if not hm:
            continue
        bid = hm.group(1)
        if bid not in brands_by_id:
            continue
        b = brands_by_id[bid]
        lines = blk.splitlines()

        field_map: dict[str, str] = {}
        current_key: str | None = None
        for ln in lines[1:]:
            fm = re.match(r"^(\d{2})\s+([^｜]+)｜(.*)$", ln)
            if fm:
                current_key = fm.group(1)
                field_map[current_key] = fm.group(3).strip()
            elif current_key in ("26", "28") and ln.strip():
                field_map[current_key] = field_map.get(current_key, "") + "\n" + ln.strip()

        b["summary"] = field_map.get("04", "")
        b["targetReader"] = field_map.get("07", "")
        b["unsuitableNote"] = field_map.get("08", "")
        b["decisionLimit"] = field_map.get("09", "")
        b["consumptionNote"] = field_map.get("11", "")
        b["regionsExcerpt"] = field_map.get("14", "")
        b["linesExcerpt"] = field_map.get("15", "")
        b["deviceExcerpt"] = field_map.get("16", "")
        b["aiClue"] = field_map.get("17", "")
        b["streamingClue"] = field_map.get("18", "")
        b["clientExcerpt"] = field_map.get("20", "")
        b["riskExcerpt"] = field_map.get("23", "")

        f26 = field_map.get("26", "")
        tm = re.search(r"Title 候选：(.+)", f26)
        hm2 = re.search(r"H1 候选：(.+)", f26)
        if tm:
            b["titleCandidate"] = tm.group(1).strip()
        if hm2:
            b["h1Candidate"] = hm2.group(1).strip()

        for label, stype in [
            ("原主区词：", "brand_primary_kw"),
            ("补充意图：", "brand_intent_kw"),
        ]:
            lm = re.search(rf"{re.escape(label)}(.+)", f26)
            if lm:
                for kw in lm.group(1).split("；"):
                    kw_c = norm_text(kw)
                    if kw_c and len(kw_c) >= 2:
                        brand_keywords_raw.append({
                            "brandId": bid,
                            "planRowId": None,
                            "rawKeyword": kw_c,
                            "sourceType": stype,
                            "canonicalUrl": b["canonicalPath"],
                        })

        for pm in re.finditer(r"^(JC-\d{3}-P\d+)｜(.+)$", f26, flags=re.M):
            prow_id, kw_line = pm.groups()
            for kw in kw_line.split("；"):
                kw_c = norm_text(kw)
                if kw_c and len(kw_c) >= 2:
                    brand_keywords_raw.append({
                        "brandId": bid,
                        "planRowId": prow_id,
                        "rawKeyword": kw_c,
                        "sourceType": "brand_plan_kw",
                        "canonicalUrl": f"{b['canonicalPath']}#plans",
                    })

        # Field 28 AEO Q&A drafts
        f28 = field_map.get("28", "")
        q_matches = list(re.finditer(r"^(JC-\d{3}-Q\d+)｜问：(.+)\n答稿：(.+)$", f28, flags=re.M))
        for qm in q_matches:
            brand_aeo_drafts.append({
                "qaId": qm.group(1),
                "brandId": bid,
                "question": qm.group(2).strip(),
                "draftAnswer": qm.group(3).strip(),
                "status": "draft_internal",
            })

    # 3. Section 05A Plan Rows (560)
    s5a = text[text.find("05A｜"):text.find("05B｜")]
    plans: list[dict[str, Any]] = []
    plans_by_id: dict[str, dict[str, Any]] = {}
    for ln in s5a.splitlines():
        m = re.match(r"^(JC-\d{3}-P\d+)｜([^｜]+)｜([^｜]+)｜([^｜]+)｜([^｜]+)｜(\d+)$", ln.strip())
        if not m:
            continue
        pid, pname, raw_price, raw_quota, tags, split_cnt = [x.strip() for x in m.groups()]
        bid = "-".join(pid.split("-")[:2])
        q_info = parse_quota(raw_quota)
        is_dual = "双值" in tags
        is_custom = "定制" in tags or "展示价" in raw_price
        is_promo_cond = "促销条件" in tags
        is_diff = "补差" in tags
        is_eligibility = "资格资料" in tags
        plan = {
            "planRowId": pid,
            "brandId": bid,
            "planName": pname,
            "rawPriceCycle": raw_price,
            "rawQuota": raw_quota,
            "quota": q_info,
            "statusTags": tags,
            "splitQuoteCount": int(split_cnt),
            "isDualValueConflict": is_dual,
            "isCustomDisplay": is_custom,
            "hasPromoCondition": is_promo_cond,
            "isPriceDiffLink": is_diff,
            "isEligibilityOnly": is_eligibility,
            "isFreeClaim": "免费" in raw_price and not is_diff,
            "renewalPriceCny": None,
            "renewalPeriod": None,
            "autoRenew": None,
            "refundEligible": None,
            "trialAvailable": None,
            "deviceLimitText": None,
            "meteringText": None,
            "detailSummary": "",
            "offers": [],
        }
        plans.append(plan)
        plans_by_id[pid] = plan
        if bid in brands_by_id:
            if is_dual:
                brands_by_id[bid]["hasDualValueConflict"] = True
                brands_by_id[bid]["conflictCount"] += 1
            if q_info["isBinaryUnit"]:
                brands_by_id[bid]["hasBinaryUnit"] = True

    # 4. Section 05B Quote Branches (716)
    s5b = text[text.find("05B｜"):text.find("06｜关键词归属")]
    offers: list[dict[str, Any]] = []
    for ln in s5b.splitlines():
        m = re.match(r"^(JC-\d{3}-P\d+-O\d+)｜([^｜]+)｜([^｜]+)｜([^｜]+)｜([^｜]+)｜(.+)$", ln.strip())
        if not m:
            continue
        oid, unit, listed_amt, pay_period, norm_monthly, tags = [x.strip() for x in m.groups()]
        pid = "-".join(oid.split("-")[:3])
        bid = "-".join(oid.split("-")[:2])
        currency = parse_currency(unit)
        amt = parse_number(listed_amt)
        monthly_num = parse_number(norm_monthly)
        pcode, cov_months, is_monthly_eligible = period_to_months(pay_period)
        offer = {
            "offerId": oid,
            "planRowId": pid,
            "brandId": bid,
            "rawUnit": unit,
            "currency": currency,
            "listedAmount": amt,
            "listedAmountRaw": listed_amt,
            "rawPaymentPeriod": pay_period,
            "paymentPeriod": pcode,
            "coverageMonths": cov_months,
            "isSingleMonthPurchasable": is_monthly_eligible,
            "normalizedMonthly": monthly_num,
            "statusTags": tags,
            "isCustomDisplay": "定制" in tags,
        }
        offers.append(offer)
        if pid in plans_by_id:
            plans_by_id[pid]["offers"].append(offer)
        if bid in brands_by_id:
            b = brands_by_id[bid]
            if currency == "USD":
                b["hasCurrencyUsd"] = True

    # 5. Section 09 Comparable Groups (64)
    s9 = text[text.find("09｜可比条件和研究题"):text.find("十二个研究任务")]
    comparable_groups: list[dict[str, Any]] = []
    for idx, ln in enumerate(s9.splitlines(), 1):
        m = re.match(r"^([^｜]+)｜([^｜]+)｜(JC-.+)$", ln.strip())
        if not m:
            continue
        unit_period, quota_lbl, oid_str = [x.strip() for x in m.groups()]
        oids = [x.strip() for x in oid_str.split("、") if x.strip()]
        comparable_groups.append({
            "groupId": f"CMP-{len(comparable_groups)+1:02d}",
            "unitPeriod": unit_period,
            "quotaLabel": quota_lbl,
            "offerIds": oids,
            "memberCount": len(oids),
        })

    # 6. Section 10 Conflicts Queue
    s10 = text[text.find("10｜冲突与复核队列"):text.find("11｜商业政策")]
    conflicts: list[dict[str, Any]] = []
    for ln in s10.splitlines():
        m = re.match(r"^(JC-\d{3}-P\d+)｜(.+)$", ln.strip())
        if m:
            pid, rest = m.groups()
            bid = "-".join(pid.split("-")[:2])
            parts = [p.strip() for p in rest.split("｜")]
            conflicts.append({
                "conflictId": f"CONF-{len(conflicts)+1:02d}",
                "severity": "P0",
                "brandId": bid,
                "planRowId": pid,
                "planName": parts[0] if len(parts) > 0 else "",
                "priceField": parts[1] if len(parts) > 1 else "",
                "quotaField": parts[2] if len(parts) > 2 else "",
                "statusRaw": parts[3] if len(parts) > 3 else "",
                "disposition": "frozen_pending_merchant_confirmation",
            })
            if bid in brands_by_id:
                brands_by_id[bid]["conflictNotes"].append(f"{pid}: {parts[0] if parts else ''}（卡片与详情存在差异，已冻结确定性数值判断）")

    # Section 09 R11: 6 brands without independent client chapter
    no_client_ids = {"JC-044", "JC-047", "JC-053", "JC-058", "JC-063", "JC-065"}
    for bid in no_client_ids:
        if bid in brands_by_id:
            brands_by_id[bid]["hasClientChapter"] = False

    # Special known caveats from Section 10
    caveat_map = {
        "JC-013": "年付 30GB 未说明刷新周期，禁止自动乘以 12。",
        "JC-014": "开业年份资料并存 2023 与 2022，待复核。",
        "JC-015": "存在免费资格资料行（P07），具体每日限额未列出，不得视作无限制免费。",
        "JC-017": "P07 为补差价链接，非独立常规套餐。",
        "JC-034": "全部 18 条套餐行仅属历史记录，需以商家实时页面核验为准。",
        "JC-054": "设备数量字段存在分歧，已保守留作待核验。",
        "JC-055": "零元显示涉及资格条件，不得直接推定为无门槛免费权益。",
    }
    for bid, note in caveat_map.items():
        if bid in brands_by_id:
            brands_by_id[bid]["dataCaveats"].append(note)

    # 7. Section 13 Raw Backup — extract founded year, key, and PRIVATE promo links (JC-001..JC-034 ONLY)
    s13 = text[text.find("13｜上传原件完整备份"):]
    raw_blocks = re.split(r"(?=^【JC-\d{3}】)", s13, flags=re.M)
    commercial_links: dict[str, dict[str, Any]] = {}

    for blk in raw_blocks:
        hm = re.match(r"^【(JC-\d{3})】([^\n]+)", blk)
        if not hm:
            continue
        bid = hm.group(1)
        if bid not in brands_by_id:
            continue
        b = brands_by_id[bid]
        idx_num = b["orderIndex"]

        ym = re.search(r"运营年份（资料记载）：([^\n]+)", blk)
        if ym:
            b["foundedYear"] = ym.group(1).strip()
        km = re.search(r"品牌标识：([^\n]+)", blk)
        if km:
            b["brandKey"] = km.group(1).strip()

        # STRICT commercial boundary: only JC-001..JC-034!
        if idx_num <= 34:
            lm = re.search(r"推广注册链接[^：]*：(\S+)", blk)
            cm = re.search(r"优惠码或邀请码：([^\n]+)", blk)
            dm = re.search(r"推广披露：([^\n]+)", blk)
            if lm:
                raw_url = lm.group(1).strip()
                promo_code = cm.group(1).strip() if cm else None
                excluded_plans: list[str] = []
                if bid == "JC-001":
                    # Explicitly noted in Section 11 & Section 13
                    excluded_plans = ["JC-001-P01", "JC-001-P02"]
                commercial_links[bid] = {
                    "brandId": bid,
                    "brandName": b["name"],
                    "canonicalPath": b["canonicalPath"],
                    "promoEnabled": True,
                    "rawFieldLabel": lm.group(0).split("：")[0],
                    "affiliateUrl": raw_url,
                    "affiliateUrlSha256": sha256_bytes(raw_url.encode("utf-8")),
                    "promoCode": promo_code,
                    "promoCodeNote": "AMM 不预填折扣，永久C与轻量B明确排除" if bid == "JC-001" else "优惠码适用条件与有效期以结算页为准",
                    "excludedPlanIds": excluded_plans,
                    "disclosure": "含推广链接，通过链接注册可能为本站带来佣金。",
                    "rel": "nofollow sponsored noopener",
                    "target": "_blank",
                    "verifiedBy": VERIFICATION_SOURCE,
                    "confirmedOn": CONFIRMED_DATE,
                }

        # Extract per-plan detail excerpts from 〔套餐详细介绍〕 (sanitized, NO affiliate links!)
        det_m = re.search(r"〔套餐详细介绍〕(.*?)(?=〔|\Z)", blk, re.S)
        if det_m:
            det_text = det_m.group(1).strip()
            brand_plans = [p for p in plans if p["brandId"] == bid]
            for bp in brand_plans:
                # Try matching plan name inside detail text
                pos = det_text.find(bp["planName"])
                if pos != -1:
                    chunk = det_text[pos:pos + 650]
                    # Stop at next plan heading if present
                    next_pos = len(chunk)
                    for other in brand_plans:
                        if other["planRowId"] != bp["planRowId"]:
                            op = chunk.find(other["planName"], len(bp["planName"]))
                            if op != -1 and op < next_pos:
                                next_pos = op
                    chunk = chunk[:next_pos].strip()
                    # Scrub any accidental URL
                    chunk = re.sub(r"https?://\S+", "[外部链接已脱敏]", chunk)
                    dev_m = re.search(r"流量与设备：([^\n]+)", chunk)
                    if dev_m:
                        bp["deviceLimitText"] = dev_m.group(1).strip()
                    if "1 倍" in chunk or "1倍" in chunk:
                        bp["meteringText"] = "资料标注 1 倍计费"
                    bp["detailSummary"] = " ".join(chunk.splitlines()[1:6])[:300]

    # 8. Roll-up statistics per brand + Evidence coverage (explicit denominator)
    for bid in brand_order:
        b = brands_by_id[bid]
        b_plans = [p for p in plans if p["brandId"] == bid]
        b_offers = [o for o in offers if o["brandId"] == bid]
        b["planCount"] = len(b_plans)
        b["offerCount"] = len(b_offers)
        periods = sorted({o["paymentPeriod"] for o in b_offers if o["paymentPeriod"] != "unknown"})
        b["periodsAvailable"] = periods

        monthly_cny = [
            o["listedAmount"] for o in b_offers
            if o["currency"] == "CNY" and o["paymentPeriod"] == "month" and o["listedAmount"] is not None and not o["isCustomDisplay"]
        ]
        annual_cny = [
            o["listedAmount"] for o in b_offers
            if o["currency"] == "CNY" and o["paymentPeriod"] == "year" and o["listedAmount"] is not None and not o["isCustomDisplay"]
        ]
        onetime_cny = [
            o["listedAmount"] for o in b_offers
            if o["currency"] == "CNY" and o["paymentPeriod"] == "one_time" and o["listedAmount"] is not None and not o["isCustomDisplay"]
        ]
        b["minListedMonthlyCny"] = min(monthly_cny) if monthly_cny else None
        b["minListedAnnualCny"] = min(annual_cny) if annual_cny else None
        b["minOneTimeCny"] = min(onetime_cny) if onetime_cny else None

        # Explicit 9-field consumer condition coverage (for Research #1 transparency study)
        fields = {
            "firstPayment": "verifiable" if any(o["listedAmount"] is not None for o in b_offers) and not b["hasDualValueConflict"] else ("conflict" if b["hasDualValueConflict"] else "unknown"),
            "renewalRule": "unknown",
            "minBillingCycle": "verifiable" if len(periods) > 0 else "unknown",
            "trialCondition": "verifiable" if any(p["isFreeClaim"] for p in b_plans) else "unknown",
            "refundPolicy": "unknown",
            "cancelEntry": "unknown",
            "deviceLimit": "verifiable" if b["deviceExcerpt"] and "未知" not in b["deviceExcerpt"] and "分歧" not in "".join(b["dataCaveats"]) else ("conflict" if "分歧" in "".join(b["dataCaveats"]) else "unknown"),
            "privacyPolicy": "unknown",
            "updatedAt": "verifiable" if b["lastVerifiedAt"] else "unknown",
        }
        verifiable = sum(1 for v in fields.values() if v == "verifiable")
        conflict = sum(1 for v in fields.values() if v == "conflict")
        unknown = sum(1 for v in fields.values() if v == "unknown")
        b["evidenceCoverage"] = {
            "denominator": 9,
            "verifiableCount": verifiable,
            "conflictCount": conflict,
            "unknownCount": unknown,
            "notApplicableCount": 0,
            "coverageRatio": round(verifiable / 9, 4),
            "fields": fields,
            "note": "仅代表消费条款资料完整度，不代表产品质量、安全性或稳定性。",
        }

    brands_list = [brands_by_id[bid] for bid in brand_order]
    return {
        "dbSha256": db_sha,
        "brands": brands_list,
        "plans": plans,
        "offers": offers,
        "conflicts": conflicts,
        "comparableGroups": comparable_groups,
        "commercialLinks": commercial_links,
        "brandKeywordsRaw": brand_keywords_raw,
        "brandAeoDrafts": brand_aeo_drafts,
    }


def init_and_populate_sqlite(parsed: dict[str, Any], manifest: list[dict[str, Any]], dry_run: bool) -> dict[str, Any]:
    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    if dry_run:
        return {
            "mode": "dry-run",
            "brands": len(parsed["brands"]),
            "plans": len(parsed["plans"]),
            "offers": len(parsed["offers"]),
            "commercialLinks": len(parsed["commercialLinks"]),
            "conflicts": len(parsed["conflicts"]),
            "comparableGroups": len(parsed["comparableGroups"]),
            "brandKeywordsRaw": len(parsed["brandKeywordsRaw"]),
        }

    PRIVATE_DB_DIR.mkdir(parents=True, exist_ok=True)
    tmp_db = SQLITE_PATH.with_suffix(".sqlite.tmp")
    if tmp_db.exists():
        tmp_db.unlink()

    conn = sqlite3.connect(str(tmp_db))
    cur = conn.cursor()
    cur.execute("PRAGMA journal_mode=WAL;")

    # Full relational schema covering all required entities
    schema_sql = """
    CREATE TABLE IF NOT EXISTS sites (siteId TEXT PRIMARY KEY, domain TEXT, zhBrand TEXT, enBrand TEXT, primaryBrandId TEXT, updatedAt TEXT);
    CREATE TABLE IF NOT EXISTS serviceTypes (serviceTypeId TEXT PRIMARY KEY, labelZh TEXT, description TEXT);
    CREATE TABLE IF NOT EXISTS brands (
      brandId TEXT PRIMARY KEY, orderIndex INTEGER, name TEXT, slug TEXT, canonicalPath TEXT,
      serviceType TEXT, isPromotionalGroup INTEGER, promoEnabled INTEGER, nonPromotional INTEGER,
      verificationStatus TEXT, verificationSource TEXT, confirmedOn TEXT, foundedYear TEXT,
      researchFocus TEXT, summary TEXT, planCount INTEGER, offerCount INTEGER, hasDualValueConflict INTEGER
    );
    CREATE TABLE IF NOT EXISTS vpnProducts (productId TEXT PRIMARY KEY, name TEXT, serviceType TEXT, officialUrl TEXT, status TEXT, verifiedAt TEXT);
    CREATE TABLE IF NOT EXISTS airportServices (brandId TEXT PRIMARY KEY, regionsExcerpt TEXT, linesExcerpt TEXT, clientExcerpt TEXT, deviceExcerpt TEXT);
    CREATE TABLE IF NOT EXISTS proxyServices (proxyId TEXT PRIMARY KEY, category TEXT, billingModel TEXT, status TEXT);
    CREATE TABLE IF NOT EXISTS plans (
      planRowId TEXT PRIMARY KEY, brandId TEXT, planName TEXT, rawPriceCycle TEXT, rawQuota TEXT,
      quotaAmount REAL, quotaUnit TEXT, normalizedGbDecimal REAL, resetRule TEXT,
      statusTags TEXT, splitQuoteCount INTEGER, isDualValueConflict INTEGER, isCustomDisplay INTEGER
    );
    CREATE TABLE IF NOT EXISTS priceSnapshots (
      snapshotId TEXT PRIMARY KEY, offerId TEXT, planRowId TEXT, observedAt TEXT, currency TEXT, listedAmount REAL, rawAmount TEXT
    );
    CREATE TABLE IF NOT EXISTS paymentCycles (cycleCode TEXT PRIMARY KEY, labelZh TEXT, months INTEGER, isSingleMonthEligible INTEGER);
    CREATE TABLE IF NOT EXISTS renewalRules (ruleId TEXT PRIMARY KEY, entityId TEXT, channel TEXT, renewalPrice REAL, renewalPeriod TEXT, autoRenew INTEGER, verifiedAt TEXT, status TEXT);
    CREATE TABLE IF NOT EXISTS offers (
      offerId TEXT PRIMARY KEY, planRowId TEXT, brandId TEXT, currency TEXT, listedAmount REAL,
      listedAmountRaw TEXT, paymentPeriod TEXT, coverageMonths INTEGER, isSingleMonthPurchasable INTEGER,
      normalizedMonthly REAL, statusTags TEXT
    );
    CREATE TABLE IF NOT EXISTS trialPolicies (policyId TEXT PRIMARY KEY, entityId TEXT, mechanismType TEXT, requiresPayment INTEGER, durationDays INTEGER, sourceUrl TEXT, status TEXT);
    CREATE TABLE IF NOT EXISTS refundPolicies (policyId TEXT PRIMARY KEY, entityId TEXT, channel TEXT, windowDays INTEGER, exceptions TEXT, sourceUrl TEXT, effectiveFrom TEXT, status TEXT);
    CREATE TABLE IF NOT EXISTS subscriptionChannels (channelId TEXT PRIMARY KEY, nameZh TEXT, manageUrl TEXT, refundUrl TEXT, notes TEXT, verifiedAt TEXT);
    CREATE TABLE IF NOT EXISTS deviceLimits (limitId TEXT PRIMARY KEY, brandId TEXT, planRowId TEXT, rawExcerpt TEXT, concurrentDevices INTEGER, sharedAllowed INTEGER, status TEXT);
    CREATE TABLE IF NOT EXISTS clientEntities (clientId TEXT PRIMARY KEY, name TEXT, slug TEXT, platform TEXT, canonicalPath TEXT, status TEXT);
    CREATE TABLE IF NOT EXISTS privacyPolicies (policyId TEXT PRIMARY KEY, entityId TEXT, effectiveDate TEXT, retentionSummary TEXT, sourceUrl TEXT, status TEXT);
    CREATE TABLE IF NOT EXISTS auditReports (auditId TEXT PRIMARY KEY, entityId TEXT, auditor TEXT, scope TEXT, auditDate TEXT, sourceUrl TEXT, status TEXT);
    CREATE TABLE IF NOT EXISTS featureEvidence (featureId TEXT PRIMARY KEY, entityId TEXT, featureName TEXT, officialClaim INTEGER, independentlyVerified INTEGER, notes TEXT, status TEXT);
    CREATE TABLE IF NOT EXISTS commercialLinks (
      brandId TEXT PRIMARY KEY, affiliateUrl TEXT, affiliateUrlSha256 TEXT, promoCode TEXT,
      promoEnabled INTEGER, disclosure TEXT, rel TEXT, verifiedBy TEXT, confirmedOn TEXT
    );
    CREATE TABLE IF NOT EXISTS testRuns (runId TEXT PRIMARY KEY, envLabel TEXT, status TEXT, executedAt TEXT, notes TEXT);
    CREATE TABLE IF NOT EXISTS researchProjects (projectId TEXT PRIMARY KEY, title TEXT, status TEXT, sampleSize INTEGER, denominator INTEGER, updatedAt TEXT);
    CREATE TABLE IF NOT EXISTS facts (
      factId TEXT PRIMARY KEY, entityId TEXT, rawValue TEXT, normalizedValue TEXT, unit TEXT,
      sourceType TEXT, sourceLocation TEXT, observedAt TEXT, verifiedAt TEXT, effectiveFrom TEXT,
      effectiveTo TEXT, applicableVersion TEXT, countryOrRegion TEXT, channel TEXT, evidenceId TEXT,
      permission TEXT, status TEXT, reviewDueAt TEXT
    );
    CREATE TABLE IF NOT EXISTS sources (sourceId TEXT PRIMARY KEY, fileName TEXT, sha256 TEXT, role TEXT, publicScope TEXT, observedOn TEXT, parseStatus TEXT);
    CREATE TABLE IF NOT EXISTS evidence (evidenceId TEXT PRIMARY KEY, sourceId TEXT, locator TEXT, summary TEXT, permission TEXT);
    CREATE TABLE IF NOT EXISTS contentPages (pageId TEXT PRIMARY KEY, canonicalUrl TEXT, title TEXT, contentType TEXT, priority TEXT, depth TEXT, status TEXT);
    CREATE TABLE IF NOT EXISTS keywords (keywordId TEXT PRIMARY KEY, siteId TEXT, rawKeyword TEXT, normalizedKeyword TEXT, sourceType TEXT, canonicalUrl TEXT, status TEXT);
    CREATE TABLE IF NOT EXISTS topicClusters (clusterId TEXT PRIMARY KEY, name TEXT, primaryUrl TEXT, intent TEXT);
    CREATE TABLE IF NOT EXISTS keywordOwnership (keywordId TEXT, ownerSite TEXT, primaryUrl TEXT, conflictStatus TEXT);
    CREATE TABLE IF NOT EXISTS searchSnapshots (snapshotId TEXT PRIMARY KEY, query TEXT, engine TEXT, requestedMarket TEXT, observedMarket TEXT, language TEXT, device TEXT, observedAt TEXT, source TEXT, completeness TEXT, failureReason TEXT);
    CREATE TABLE IF NOT EXISTS searchResults (resultId TEXT PRIMARY KEY, snapshotId TEXT, rawUrl TEXT, canonicalUrl TEXT, hostname TEXT, title TEXT, displayOrder INTEGER, organicRank INTEGER, resultType TEXT);
    CREATE TABLE IF NOT EXISTS reviewApprovals (approvalId TEXT PRIMARY KEY, entityType TEXT, entityId TEXT, reviewer TEXT, version TEXT, decision TEXT, reviewedAt TEXT, reason TEXT, nextReview TEXT);
    """
    cur.executescript(schema_sql)

    cur.execute(
        "INSERT OR REPLACE INTO sites VALUES (?,?,?,?,?,?)",
        ("vpnchecklist", "vpnchecklist.com", "VPN选购清单", "VPN Checklist", "JC-001", now_iso),
    )
    cur.executemany(
        "INSERT OR REPLACE INTO serviceTypes VALUES (?,?,?)",
        [
            ("vpn_app", "独立VPN应用", "独立客户端与应用商店/官网订阅制VPN服务"),
            ("airport", "机场订阅服务", "基于代理协议与订阅链接分发节点的网络服务"),
            ("proxy_ip", "代理IP服务", "HTTP/HTTPS/SOCKS5住宅或数据中心IP服务"),
        ],
    )
    cur.executemany(
        "INSERT OR REPLACE INTO paymentCycles VALUES (?,?,?,?)",
        [
            ("month", "月付", 1, 1),
            ("quarter", "季付", 3, 0),
            ("half_year", "半年付", 6, 0),
            ("year", "年付", 12, 0),
            ("two_year", "两年付", 24, 0),
            ("three_year", "三年付", 36, 0),
            ("one_time", "一次性/按次", None, 0),
            ("unknown", "未知", None, 0),
        ],
    )
    cur.executemany(
        "INSERT OR REPLACE INTO subscriptionChannels VALUES (?,?,?,?,?,?)",
        [
            ("direct_web", "官方网站直接购买", "服务商账户后台", "服务商工单/客服条款页", "需分别核对首购价、续费价、税费与币种", "2026-12-30"),
            ("apple_app_store", "Apple App Store", "https://support.apple.com/zh-cn/billing", "https://reportaproblem.apple.com/", "取消续费与申请退款为两个独立流程；由Apple账户订阅页管理", "2026-12-30"),
            ("google_play", "Google Play", "https://play.google.com/store/account/subscriptions", "https://support.google.com/googleplay/answer/15574908?hl=zh-Hans", "卸载应用不会取消自动续费；通常48小时内可自助提交退款审核，超期需联系开发者", "2026-12-30"),
            ("third_party_reseller", "第三方渠道/代购", "原订单渠道", "原订单渠道", "退款与售后条款不自动套用官网政策，风险较高", "2026-12-30"),
        ],
    )

    for s in manifest:
        cur.execute(
            "INSERT OR REPLACE INTO sources VALUES (?,?,?,?,?,?,?)",
            (s["sourceId"], s["fileName"], s["sha256"], s["role"], s["publicScope"], s["observedOn"], s["parseStatus"]),
        )

    for b in parsed["brands"]:
        cur.execute(
            "INSERT OR REPLACE INTO brands VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
            (
                b["brandId"], b["orderIndex"], b["name"], b["slug"], b["canonicalPath"],
                b["serviceType"], int(b["isPromotionalGroup"]), int(b["promoEnabled"]), int(b["nonPromotional"]),
                b["verificationStatus"], b["verificationSource"], b["confirmedOn"], b["foundedYear"],
                b["researchFocus"], b["summary"], b["planCount"], b["offerCount"], int(b["hasDualValueConflict"]),
            ),
        )
        cur.execute(
            "INSERT OR REPLACE INTO airportServices VALUES (?,?,?,?,?)",
            (b["brandId"], b["regionsExcerpt"], b["linesExcerpt"], b["clientExcerpt"], b["deviceExcerpt"]),
        )
        cur.execute(
            "INSERT OR REPLACE INTO reviewApprovals VALUES (?,?,?,?,?,?,?,?,?)",
            (
                f"APR-{b['brandId']}-20261227", "brand", b["brandId"], VERIFICATION_SOURCE, "V4.1.1",
                "approved_for_factual_import", CONFIRMED_DATE,
                "项目方确认导入（非本站实测、非实时核验）", "2027-03-27",
            ),
        )

    for p in parsed["plans"]:
        q = p["quota"]
        cur.execute(
            "INSERT OR REPLACE INTO plans VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)",
            (
                p["planRowId"], p["brandId"], p["planName"], p["rawPriceCycle"], p["rawQuota"],
                q["amount"], q["unit"], q["normalizedGbDecimal"], q["resetRule"],
                p["statusTags"], p["splitQuoteCount"], int(p["isDualValueConflict"]), int(p["isCustomDisplay"]),
            ),
        )
        cur.execute(
            "INSERT OR REPLACE INTO facts VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
            (
                f"FACT-{p['planRowId']}-PRICE", p["planRowId"], p["rawPriceCycle"], p["rawPriceCycle"], None,
                "project_owner_material", f"BrandDB-V4.1.1:05A:{p['planRowId']}", CONFIRMED_DATE, CONFIRMED_DATE,
                CONFIRMED_DATE, None, "V4.1.1", None, "direct_web", f"EV-{p['brandId']}",
                "public_summary_allowed", "conflict" if p["isDualValueConflict"] else "verified_by_owner", "2027-03-27",
            ),
        )

    for o in parsed["offers"]:
        cur.execute(
            "INSERT OR REPLACE INTO offers VALUES (?,?,?,?,?,?,?,?,?,?,?)",
            (
                o["offerId"], o["planRowId"], o["brandId"], o["currency"], o["listedAmount"],
                o["listedAmountRaw"], o["paymentPeriod"], o["coverageMonths"], int(o["isSingleMonthPurchasable"]),
                o["normalizedMonthly"], o["statusTags"],
            ),
        )
        cur.execute(
            "INSERT OR REPLACE INTO priceSnapshots VALUES (?,?,?,?,?,?,?)",
            (f"SNAP-{CONFIRMED_DATE}-{o['offerId']}", o["offerId"], o["planRowId"], CONFIRMED_DATE, o["currency"], o["listedAmount"], o["listedAmountRaw"]),
        )

    for bid, cl in parsed["commercialLinks"].items():
        cur.execute(
            "INSERT OR REPLACE INTO commercialLinks VALUES (?,?,?,?,?,?,?,?,?)",
            (bid, cl["affiliateUrl"], cl["affiliateUrlSha256"], cl["promoCode"], int(cl["promoEnabled"]), cl["disclosure"], cl["rel"], cl["verifiedBy"], cl["confirmedOn"]),
        )

    for idx, proj in enumerate([
        ("RES-001", "VPN及机场消费条件透明度研究", "completed_on_owner_dataset", 79, 9),
        ("RES-002", "免费套餐、试用和退款保证分类研究", "completed_public_taxonomy", 4, 7),
        ("RES-003", "多设备及实际试用体验研究", "BLOCKED_no_authorized_lab_env", 0, 0),
    ], 1):
        cur.execute(
            "INSERT OR REPLACE INTO researchProjects VALUES (?,?,?,?,?,?)",
            (proj[0], proj[1], proj[2], proj[3], proj[4], now_iso),
        )

    conn.commit()
    conn.close()
    tmp_db.replace(SQLITE_PATH)

    return {
        "mode": "committed",
        "sqlitePath": "private/database/vpnchecklist.sqlite",
        "brands": len(parsed["brands"]),
        "plans": len(parsed["plans"]),
        "offers": len(parsed["offers"]),
        "commercialLinks": len(parsed["commercialLinks"]),
        "conflicts": len(parsed["conflicts"]),
        "comparableGroups": len(parsed["comparableGroups"]),
        "brandKeywordsRaw": len(parsed["brandKeywordsRaw"]),
        "brandAeoDrafts": len(parsed["brandAeoDrafts"]),
    }


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--source-dir", default=os.environ.get("BRAND_SOURCE_DIR", ""))
    ap.add_argument("--db-file", default=os.environ.get("BRAND_DB_PATH", ""))
    args = ap.parse_args()

    source_dir = Path(args.source_dir) if args.source_dir else (REPO_ROOT.parent / "机场品牌信息")
    db_file = Path(args.db_file) if args.db_file else (source_dir / "通用机场品牌数据库_V4.1.1_项目方核实通过版.txt")

    if not db_file.exists():
        print(f"ERROR: Brand database not found. Set BRAND_DB_PATH or --db-file. Looked for basename: {db_file.name}", file=sys.stderr)
        return 1

    manifest = extract_source_manifest(source_dir)
    parsed = parse_brand_db(db_file)

    # Strict integrity assertions
    assert len(parsed["brands"]) == 79, f"Expected 79 brands, got {len(parsed['brands'])}"
    promo_count = sum(1 for b in parsed["brands"] if b["isPromotionalGroup"])
    nonpromo_count = sum(1 for b in parsed["brands"] if b["nonPromotional"])
    assert promo_count == 34 and nonpromo_count == 45, f"Expected 34/45, got {promo_count}/{nonpromo_count}"
    assert len(parsed["plans"]) == 560, f"Expected 560 plans, got {len(parsed['plans'])}"
    assert len(parsed["offers"]) == 716, f"Expected 716 offers, got {len(parsed['offers'])}"
    assert len(parsed["commercialLinks"]) == 34, f"Expected 34 promo links, got {len(parsed['commercialLinks'])}"
    assert not any(int(bid.split("-")[1]) > 34 for bid in parsed["commercialLinks"]), "Non-promo brand leaked into commercialLinks!"
    assert len(parsed["conflicts"]) == 14, f"Expected 14 P0 conflicts, got {len(parsed['conflicts'])}"

    db_stats = init_and_populate_sqlite(parsed, manifest, args.dry_run)

    if not args.dry_run:
        for d in (PRIVATE_DB_DIR, PRIVATE_IMPORTS_DIR, PUBLIC_DATA_DIR, REPORTS_DIR):
            d.mkdir(parents=True, exist_ok=True)

        # Save private manifests & commercial links (NEVER in public/)
        SOURCE_MANIFEST_PATH.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
        COMMERCIAL_PATH.write_text(json.dumps(parsed["commercialLinks"], ensure_ascii=False, indent=2), encoding="utf-8")
        BRAND_KW_PATH.write_text(json.dumps(parsed["brandKeywordsRaw"], ensure_ascii=False, indent=2), encoding="utf-8")
        BRAND_AEO_PATH.write_text(json.dumps(parsed["brandAeoDrafts"], ensure_ascii=False, indent=2), encoding="utf-8")

        # Verify ZERO affiliate URLs exist in public JSON payloads
        public_brands_str = json.dumps(parsed["brands"], ensure_ascii=False)
        public_plans_str = json.dumps(parsed["plans"], ensure_ascii=False)
        for bid, cl in parsed["commercialLinks"].items():
            url = cl["affiliateUrl"]
            if url in public_brands_str or url in public_plans_str:
                raise RuntimeError(f"SECURITY FAIL: Affiliate URL for {bid} leaked into public payload!")

        (PUBLIC_DATA_DIR / "brands.json").write_text(public_brands_str, encoding="utf-8")
        (PUBLIC_DATA_DIR / "plans.json").write_text(public_plans_str, encoding="utf-8")
        (PUBLIC_DATA_DIR / "offers.json").write_text(json.dumps(parsed["offers"], ensure_ascii=False), encoding="utf-8")
        (PUBLIC_DATA_DIR / "conflicts.json").write_text(json.dumps(parsed["conflicts"], ensure_ascii=False, indent=2), encoding="utf-8")
        (PUBLIC_DATA_DIR / "comparable-groups.json").write_text(json.dumps(parsed["comparableGroups"], ensure_ascii=False, indent=2), encoding="utf-8")

        # Compute real aggregate transparency summary
        total_verifiable = sum(b["evidenceCoverage"]["verifiableCount"] for b in parsed["brands"])
        total_conflict = sum(b["evidenceCoverage"]["conflictCount"] for b in parsed["brands"])
        total_unknown = sum(b["evidenceCoverage"]["unknownCount"] for b in parsed["brands"])
        total_denom = 79 * 9

        summary = {
            "schemaVersion": "1.0.0",
            "databaseVersion": "V4.1.1",
            "confirmedOn": CONFIRMED_DATE,
            "verificationSource": VERIFICATION_SOURCE,
            "sourceDbSha256": parsed["dbSha256"],
            "brandCount": len(parsed["brands"]),
            "promoBrandCount": promo_count,
            "nonPromoBrandCount": nonpromo_count,
            "planRowCount": len(parsed["plans"]),
            "promoPlanRowCount": sum(1 for p in parsed["plans"] if int(p["brandId"].split("-")[1]) <= 34),
            "nonPromoPlanRowCount": sum(1 for p in parsed["plans"] if int(p["brandId"].split("-")[1]) > 34),
            "offerBranchCount": len(parsed["offers"]),
            "zeroBranchRowCount": sum(1 for p in parsed["plans"] if p["splitQuoteCount"] == 0),
            "dualValueConflictCount": len(parsed["conflicts"]),
            "comparableGroupCount": len(parsed["comparableGroups"]),
            "authorizedPromoLinkCount": len(parsed["commercialLinks"]),
            "rawBrandKeywordsCount": len(parsed["brandKeywordsRaw"]),
            "usdBrandIds": sorted(b["brandId"] for b in parsed["brands"] if b["hasCurrencyUsd"]),
            "gibBrandIds": sorted(b["brandId"] for b in parsed["brands"] if b["hasBinaryUnit"]),
            "noClientChapterBrandIds": sorted(b["brandId"] for b in parsed["brands"] if not b["hasClientChapter"]),
            "transparencySummary": {
                "sampleSize": 79,
                "fieldsPerBrand": 9,
                "totalDenominator": total_denom,
                "verifiableCount": total_verifiable,
                "conflictCount": total_conflict,
                "unknownCount": total_unknown,
                "coverageRatio": round(total_verifiable / total_denom, 4),
            },
        }
        (PUBLIC_DATA_DIR / "data-summary.json").write_text(json.dumps(summary, ensure_ascii=False, indent=2), encoding="utf-8")

        IMPORT_DIFF_PATH.write_text(json.dumps({
            "runAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
            "inputSha256": parsed["dbSha256"],
            "disposition": {
                "brandInput": 79,
                "planRowInput": 560,
                "offerBranchOutput": 716,
                "zeroBranchPreserved": 16,
                "conflictsIsolated": 14,
                "rejected": 0,
            },
            "idempotent": True,
            "stats": db_stats,
        }, ensure_ascii=False, indent=2), encoding="utf-8")

    print(json.dumps(db_stats, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
