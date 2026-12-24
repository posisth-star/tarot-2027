# -*- coding: utf-8 -*-
"""타로 웹앱 78장 콘텐츠 빌드용 공통 헬퍼.

E(kw, sum, sym, text, general, love, money, career, adv, cau)
  kw  : 키워드 4개 (리스트)
  sum : 오늘의 한 줄 요약
  sym : 카드 상징 한 줄
  text: 이 카드가 전하는 전체 메시지 (3~4문장)
  general / love / money / career : 고민 분야별 맞춤 상세 풀이 (각 2문장 + 수트 마무리 문장이 자동 결합)
  adv : 지금 당장 챙길 행동 조언
  cau : 조심할 점
"""


def E(kw, sm, sy, tx, ge, lo, mo, ca, ad, cu):
    return {
        "kw": kw, "sum": sm, "sym": sy, "text": tx,
        "general": ge, "love": lo, "money": mo, "career": ca,
        "adv": ad, "cau": cu,
    }


def L(color, hexv, number, item):
    return {"color": color, "hex": hexv, "number": number, "item": item}


def C(cid, num, name, en, sym, up, rv, lucky):
    return {
        "id": cid, "num": num, "name": name, "en": en,
        "arcana": "major", "suit": "", "rank": 0, "sym": sym,
        "up": up, "rv": rv, "lucky": lucky,
    }


def M(cid, suit, rank, num, name, en, up, rv, lucky):
    return {
        "id": cid, "num": num, "name": name, "en": en,
        "arcana": "minor", "suit": suit, "rank": rank, "sym": "",
        "up": up, "rv": rv, "lucky": lucky,
    }
