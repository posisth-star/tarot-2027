# -*- coding: utf-8 -*-
"""78장 콘텐츠를 합쳐 assets/data.js 로 빌드.

- 메이저 22 + 마이너 56 = 78장 검증
- 분야별 풀이 끝에 수트 원소별 마무리 문장 1개를 붙여 3문장으로 완성
"""
import json
import os
import sys

BASE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, BASE)

from major import MAJOR
from wands import WANDS
from cups import CUPS
from swords import SWORDS
from pentacles import PENTACLES

SUITS = {
    "wands": {
        "label": "완즈", "en": "WANDS", "element": "불", "key": "열정 · 행동 · 의지",
        "group": "완즈 수트 · 불의 원소", "groupEn": "WANDS · FIRE",
    },
    "cups": {
        "label": "컵", "en": "CUPS", "element": "물", "key": "감정 · 관계 · 직관",
        "group": "컵 수트 · 물의 원소", "groupEn": "CUPS · WATER",
    },
    "swords": {
        "label": "소드", "en": "SWORDS", "element": "공기", "key": "사고 · 말 · 결단",
        "group": "소드 수트 · 공기의 원소", "groupEn": "SWORDS · AIR",
    },
    "pentacles": {
        "label": "펜타클", "en": "PENTACLES", "element": "흙", "key": "돈 · 일 · 현실",
        "group": "펜타클 수트 · 흙의 원소", "groupEn": "PENTACLES · EARTH",
    },
}

CLOSERS = {
    "wands": {
        "up": {
            "general": "불의 원소가 2027년의 추진력을 밀어 올리니, 생각만 하던 일을 이번 달 안에 하나 시작해 보세요.",
            "love": "완즈의 뜨거운 기운은 표현할 때 관계가 살아납니다. 마음이 있다면 머뭇거리지 말고 먼저 말을 걸어 보세요.",
            "money": "불의 수트는 수입의 속도를 높입니다. 작은 기회라도 손에 잡히면 바로 움직여 보세요.",
            "career": "완즈는 실행력의 수트입니다. 완벽한 준비를 기다리지 말고 첫 단계를 바로 시작하세요.",
        },
        "rv": {
            "general": "다만 불이 과하면 타 버리니, 속도보다 방향을 먼저 확인하세요.",
            "love": "감정이 앞설수록 상대의 속도도 함께 살펴 주세요.",
            "money": "충동이 수입을 갉아먹지 않도록 지출 전 하루만 멈춰 보세요.",
            "career": "열정을 한 방향으로 모으면 지금의 흔들림도 곧 추진력으로 바뀝니다.",
        },
    },
    "cups": {
        "up": {
            "general": "물의 원소가 마음을 부드럽게 적시니, 감정을 억누르지 말고 흐르게 두세요.",
            "love": "컵의 수트는 마음이 먼저 통하는 관계를 엽니다. 솔직한 표현 하나가 큰 차이를 만듭니다.",
            "money": "물의 기운은 사람을 통해 돈이 흐르게 합니다. 지인과 거래처와의 연락을 챙겨 보세요.",
            "career": "컵은 사람을 움직이는 수트입니다. 마음을 읽고 공감하는 태도가 일의 성과로 이어집니다.",
        },
        "rv": {
            "general": "감정에 휩쓸리지 않도록, 마음이 가라앉은 뒤에 결정하세요.",
            "love": "서운함을 짐작으로 키우지 말고 한 문장으로 솔직하게 말해 보세요.",
            "money": "마음이 가라앉으면 돈을 쓰는 기준도 맑아집니다. 숫자와 감정을 함께 살펴보세요.",
            "career": "감정과 일을 분리해, 사실을 기준으로 판단해 보세요.",
        },
    },
    "swords": {
        "up": {
            "general": "공기의 원소가 생각을 맑게 하니, 고민을 한 문장으로 적으면 결론이 보입니다.",
            "love": "소드의 수트는 솔직한 대화가 관계를 정리해 줍니다. 날을 세우지 말고 진심을 담으세요.",
            "money": "공기는 분석의 수트입니다. 숫자로 적어 보면 새는 곳이 분명해집니다.",
            "career": "소드는 판단과 기획의 수트입니다. 결론부터 말하면 일이 빠르게 풀립니다.",
        },
        "rv": {
            "general": "생각이 많아질수록 결정을 미루지 말고, 확인된 사실 하나에 집중하세요.",
            "love": "말이 칼이 되지 않도록 한 박자 쉬고 표현하세요.",
            "money": "머리로만 계산하지 말고 실제 숫자를 적어 확인하세요.",
            "career": "확인하지 않은 정보로 판단하지 말고, 한 번 더 물어보세요.",
        },
    },
    "pentacles": {
        "up": {
            "general": "흙의 원소가 현실의 기초를 다지니, 계획을 숫자와 날짜로 바꿔 보세요.",
            "love": "펜타클의 수트는 꾸준함이 마음을 증명하는 관계를 만듭니다. 작은 약속을 지켜 보세요.",
            "money": "흙은 돈의 수트입니다. 지금 시작한 저축과 수입 계획을 꾸준히 이어 가세요.",
            "career": "펜타클은 실무의 수트입니다. 성과를 기록과 숫자로 남기면 인정받습니다.",
        },
        "rv": {
            "general": "현실을 외면하지 말고, 작은 것부터 손에 잡히게 정리하세요.",
            "love": "조건만 따지거나 약속을 미루지 말고, 지금 할 수 있는 작은 행동을 보여 주세요.",
            "money": "새는 돈과 묶인 돈을 한 번 점검하고, 우선순위를 다시 정하세요.",
            "career": "조급하게 성과를 내려 하지 말고, 기본과 루틴을 다시 확인하세요.",
        },
    },
}

FIELDS = ["general", "love", "money", "career"]

# 행동 조언·조심할 점을 2문장으로 완성하는 수트별 마무리 문장
ADV_CLOSER = {
    "up": {
        "wands": "떠오른 생각은 미루지 말고 오늘 안에 몸으로 옮겨 보세요.",
        "cups": "마음이 움직인 순간을 놓치지 말고 짧게라도 표현해 보세요.",
        "swords": "머릿속 결론을 한 문장으로 적어 오늘 바로 행동으로 확인하세요.",
        "pentacles": "계획을 숫자와 날짜로 바꿔 이번 주에 하나를 끝내 보세요.",
        "major": "이 카드의 메시지를 오늘 할 수 있는 작은 행동 하나로 바꿔 보세요.",
    },
    "rv": {
        "wands": "서두르지 말고 오늘 할 수 있는 가장 작은 한 걸음부터 다시 시작하세요.",
        "cups": "서운한 마음은 잠시 내려놓고 지금 내 마음을 다정하게 돌봐 주세요.",
        "swords": "생각이 많아질수록 한 가지 사실만 적어 두고 천천히 결정하세요.",
        "pentacles": "부족한 것을 탓하기보다 지금 가진 것부터 차근히 정리해 보세요.",
        "major": "이 카드가 비추는 그림자를 인정하고 작은 변화 하나를 마음에 새겨 보세요.",
    },
}
CAU_CLOSER = {
    "up": {
        "wands": "기세가 좋을수록 주변의 속도도 살피며 함께 가세요.",
        "cups": "감정이 앞서면 한 번 숨을 고르고 말하세요.",
        "swords": "옳은 말도 상대에게 어떻게 들릴지 한 번 더 생각하세요.",
        "pentacles": "작은 지출과 약속을 기록으로 남겨 두면 안전합니다.",
        "major": "좋은 흐름일수록 기본과 건강을 챙기세요.",
    },
    "rv": {
        "wands": "지친 마음을 억지로 끌고 가지 말고 충분히 쉬어 주세요.",
        "cups": "혼자 감당하지 말고 믿는 사람에게 마음을 나눠 보세요.",
        "swords": "불안이 커질 때일수록 확인된 사실과 추측을 구분하세요.",
        "pentacles": "서두르다 같은 실수를 반복하지 않도록 한 번 더 점검하세요.",
        "major": "스스로를 탓하지 말고 한 호흡 쉬며 다시 시작하세요.",
    },
}


def enrich(card):
    c = dict(card)
    if c["arcana"] == "major":
        c["group"] = "메이저 아르카나"
        c["groupEn"] = "MAJOR ARCANA"
        c["rankLabel"] = c["num"]
        key = "major"
    else:
        s = SUITS[c["suit"]]
        c["group"] = s["group"]
        c["groupEn"] = s["groupEn"]
        c["rankLabel"] = c["num"]
        key = c["suit"]
        for orient in ("up", "rv"):
            for f in FIELDS:
                c[orient][f] = c[orient][f].rstrip() + " " + CLOSERS[c["suit"]][orient][f]
    for orient in ("up", "rv"):
        c[orient]["adv"] = c[orient]["adv"].rstrip() + " " + ADV_CLOSER[orient][key]
        c[orient]["cau"] = c[orient]["cau"].rstrip() + " " + CAU_CLOSER[orient][key]
    return c


def main():
    cards = MAJOR + WANDS + CUPS + SWORDS + PENTACLES
    assert len(MAJOR) == 22, len(MAJOR)
    for suit_cards in (WANDS, CUPS, SWORDS, PENTACLES):
        assert len(suit_cards) == 14, len(suit_cards)
    assert len(cards) == 78, len(cards)
    ids = [c["id"] for c in cards]
    assert len(set(ids)) == 78

    out = []
    for card in cards:
        c = enrich(card)
        for orient in ("up", "rv"):
            o = c[orient]
            assert len(o["kw"]) == 4, (c["id"], orient, o["kw"])
            for k in ("sum", "sym", "text", "general", "love", "money", "career", "adv", "cau"):
                assert isinstance(o[k], str) and len(o[k]) >= 15, (c["id"], orient, k, o[k])
        lk = c["lucky"]
        assert set(lk.keys()) == {"color", "hex", "number", "item"} and lk["hex"].startswith("#"), (c["id"], lk)
        out.append(c)

    dest = os.path.join(os.path.dirname(BASE), "assets", "data.js")
    js = "/* 크리스마스 특별 타로 · 78장 풀 덱 (메이저 22 + 마이너 56) — 자동 빌드 */\n"
    js += "window.TAROT = " + json.dumps(out, ensure_ascii=False, indent=1) + ";\n"
    js += "window.DECK_COUNT = " + str(len(out)) + ";\n"
    with open(dest, "w", encoding="utf-8") as f:
        f.write(js)
    print("built", dest, len(out), "cards,", len(js), "chars,", round(len(js) / 1024), "KB")

    # 품질 점검: 한글 문장 안에 중국어/영어 단어가 섞였는지
    import re
    bad = []
    for c in out:
        for orient in ("up", "rv"):
            for k, v in c[orient].items():
                vals = v if isinstance(v, list) else [v]
                for s in vals:
                    if re.search(r"[\u4e00-\u9fff]", s):
                        bad.append((c["id"], orient, k, s[:60]))
                    if re.search(r"[A-Za-z]{2,}", s):
                        bad.append((c["id"], orient, k, s[:60]))
    for b in bad:
        print("CHECK", b)
    print("suspicious:", len(bad))


if __name__ == "__main__":
    main()
