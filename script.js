(() => {
  'use strict';

  // =========================================================================
  // 1. Formal DFA Specification: M = (Q, Σ, δ, q0, F) — 37 States
  //    Format: [Channel: SH|FB|TK|WK|LZ]-[Date: YYMMDD]-[Category: 01..05]-[Sequence: 0001..9999]
  //    Century Convention: YY represents 2000–2099 (20YY); leap year iff YY mod 4 === 0.
  //    Enforces exact day bounds: 29 (leap Feb), 28 (non-leap Feb), 30 (Apr/Jun/Sep/Nov), 31 (Jan/Mar/May/Jul/Aug/Oct/Dec).
  // =========================================================================
  const STATES = [
    'q0', 'q_S', 'q_F', 'q_T', 'q_W', 'q_L', 'q_ch',
    'q_y1', 'q_y_even', 'q_y_odd',
    'q_m1_L', 'q_m1_N', 'q_m0_L', 'q_m0_N', 'q_m1x',
    'q_d_feb29', 'q_d_feb28', 'q_d_30', 'q_d_31',
    'q_d0', 'q_d12', 'q_d28', 'q_d30', 'q_d31',
    'q_sep2',
    'q_c1', 'q_c2', 'q_sep3',
    'q_s1', 'q_s2n', 'q_s3n', 'q_s4n', 'q_s1z', 'q_s2z', 'q_s3z',
    'q_acc', 'q_dead'
  ];

  const ACCEPT_STATES = new Set(['q_acc']);
  const START_STATE = 'q0';

  const isDigit = (c) => c >= '0' && c <= '9';
  const isDigit1to9 = (c) => c >= '1' && c <= '9';
  const isDigit0to8 = (c) => c >= '0' && c <= '8';
  const isDigit0to1 = (c) => c === '0' || c === '1';
  const isDigit1to5 = (c) => c >= '1' && c <= '5';
  const isEvenDigit = (c) => c === '0' || c === '2' || c === '4' || c === '6' || c === '8';
  const isOddDigit = (c) => c === '1' || c === '3' || c === '5' || c === '7' || c === '9';
  const isLeapAfterEven = (c) => c === '0' || c === '4' || c === '8';
  const isNonLeapAfterEven = (c) => isDigit(c) && !isLeapAfterEven(c);
  const isLeapAfterOdd = (c) => c === '2' || c === '6';
  const isNonLeapAfterOdd = (c) => isDigit(c) && !isLeapAfterOdd(c);

  const CHANNEL_NAMES = {
    SH: 'Shopee',
    FB: 'Facebook',
    TK: 'TikTok Shop',
    WK: 'Walk-in',
    LZ: 'Lazada'
  };

  const MONTH_SHORT = [
    '', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
  ];

  const CATEGORY_NAMES = {
    '1': '01 (Fashion & Apparel)',
    '2': '02 (Beauty & Personal Care)',
    '3': '03 (Consumer Electronics & Accessories)',
    '4': '04 (Home, Living & Household Care)',
    '5': '05 (Food, Beverage & Health Essentials)'
  };

  const CATEGORY_SHORT = {
    '1': 'Fashion & Apparel',
    '2': 'Beauty & Personal Care',
    '3': 'Consumer Electronics',
    '4': 'Home & Living',
    '5': 'Food & Essentials'
  };

  const STATE_SPECS = {
    q0: {
      expectLabel: 'S, F, T, W, or L',
      role: 'Start state; branches on channel first letter (SH, FB, TK, WK, LZ)',
      transitions: [
        { test: (c) => c === 'S', to: 'q_S', edgeLabel: 'S', ruleDesc: "Channel lead 'S' (Shopee)" },
        { test: (c) => c === 'F', to: 'q_F', edgeLabel: 'F', ruleDesc: "Channel lead 'F' (Facebook)" },
        { test: (c) => c === 'T', to: 'q_T', edgeLabel: 'T', ruleDesc: "Channel lead 'T' (TikTok Shop)" },
        { test: (c) => c === 'W', to: 'q_W', edgeLabel: 'W', ruleDesc: "Channel lead 'W' (Walk-in)" },
        { test: (c) => c === 'L', to: 'q_L', edgeLabel: 'L', ruleDesc: "Channel lead 'L' (Lazada)" }
      ]
    },
    q_S: {
      expectLabel: "'H'",
      role: 'Channel Shopee: expects H after S',
      transitions: [{ test: (c) => c === 'H', to: 'q_ch', edgeLabel: 'H', ruleDesc: "Completes channel 'SH' (Shopee)" }]
    },
    q_F: {
      expectLabel: "'B'",
      role: 'Channel Facebook: expects B after F',
      transitions: [{ test: (c) => c === 'B', to: 'q_ch', edgeLabel: 'B', ruleDesc: "Completes channel 'FB' (Facebook)" }]
    },
    q_T: {
      expectLabel: "'K'",
      role: 'Channel TikTok Shop: expects K after T',
      transitions: [{ test: (c) => c === 'K', to: 'q_ch', edgeLabel: 'K', ruleDesc: "Completes channel 'TK' (TikTok Shop)" }]
    },
    q_W: {
      expectLabel: "'K'",
      role: 'Channel Walk-in: expects K after W',
      transitions: [{ test: (c) => c === 'K', to: 'q_ch', edgeLabel: 'K', ruleDesc: "Completes channel 'WK' (Walk-in)" }]
    },
    q_L: {
      expectLabel: "'Z'",
      role: 'Channel Lazada: expects Z after L',
      transitions: [{ test: (c) => c === 'Z', to: 'q_ch', edgeLabel: 'Z', ruleDesc: "Completes channel 'LZ' (Lazada)" }]
    },
    q_ch: {
      expectLabel: "'-'",
      role: 'Channel valid; expects first hyphen separator',
      transitions: [{ test: (c) => c === '-', to: 'q_y1', edgeLabel: '-', ruleDesc: "First '-' separator" }]
    },
    q_y1: {
      expectLabel: '[0-9]',
      role: 'Year tens digit (2000–2099); branches on even vs. odd for mod-4 leap check',
      transitions: [
        { test: isEvenDigit, to: 'q_y_even', edgeLabel: '0,2,4,6,8', ruleDesc: (c) => `Year tens '${c}' (even; 20${c}x)` },
        { test: isOddDigit, to: 'q_y_odd', edgeLabel: '1,3,5,7,9', ruleDesc: (c) => `Year tens '${c}' (odd; 20${c}x)` }
      ]
    },
    q_y_even: {
      expectLabel: '[0-9]',
      role: 'Year ones digit after even tens: 0,4,8 -> leap year; others -> non-leap',
      transitions: [
        { test: isLeapAfterEven, to: 'q_m1_L', edgeLabel: '0,4,8', ruleDesc: (c) => `Year ones '${c}' -> Leap year (YY mod 4 = 0)` },
        { test: isNonLeapAfterEven, to: 'q_m1_N', edgeLabel: '1,2,3,5,6,7,9', ruleDesc: (c) => `Year ones '${c}' -> Non-leap year` }
      ]
    },
    q_y_odd: {
      expectLabel: '[0-9]',
      role: 'Year ones digit after odd tens: 2,6 -> leap year; others -> non-leap',
      transitions: [
        { test: isLeapAfterOdd, to: 'q_m1_L', edgeLabel: '2,6', ruleDesc: (c) => `Year ones '${c}' -> Leap year (YY mod 4 = 0)` },
        { test: isNonLeapAfterOdd, to: 'q_m1_N', edgeLabel: '0,1,3,4,5,7,8,9', ruleDesc: (c) => `Year ones '${c}' -> Non-leap year` }
      ]
    },
    q_m1_L: {
      expectLabel: "'0' or '1'",
      role: 'Leap-year month lead digit (0 -> q_m0_L; 1 -> shared q_m1x)',
      transitions: [
        { test: (c) => c === '0', to: 'q_m0_L', edgeLabel: '0', ruleDesc: "Leap-year month lead '0' (01–09)" },
        { test: (c) => c === '1', to: 'q_m1x', edgeLabel: '1', ruleDesc: "Month lead '1' (shared 10–12)" }
      ]
    },
    q_m1_N: {
      expectLabel: "'0' or '1'",
      role: 'Non-leap-year month lead digit (0 -> q_m0_N; 1 -> shared q_m1x)',
      transitions: [
        { test: (c) => c === '0', to: 'q_m0_N', edgeLabel: '0', ruleDesc: "Non-leap month lead '0' (01–09)" },
        { test: (c) => c === '1', to: 'q_m1x', edgeLabel: '1', ruleDesc: "Month lead '1' (shared 10–12)" }
      ]
    },
    q_m0_L: {
      expectLabel: '[1-9]',
      role: 'Leap-year month 01–09 (02 -> Feb max 29; merges 30d/31d)',
      transitions: [
        { test: (c) => c === '2', to: 'q_d_feb29', edgeLabel: '2', ruleDesc: 'Month 02 (Leap Feb: max 29 days)' },
        { test: (c) => c === '4' || c === '6' || c === '9', to: 'q_d_30', edgeLabel: '4,6,9', ruleDesc: (c) => `Month 0${c} (max 30 days)` },
        { test: (c) => c === '1' || c === '3' || c === '5' || c === '7' || c === '8', to: 'q_d_31', edgeLabel: '1,3,5,7,8', ruleDesc: (c) => `Month 0${c} (max 31 days)` }
      ]
    },
    q_m0_N: {
      expectLabel: '[1-9]',
      role: 'Non-leap-year month 01–09 (02 -> Feb max 28; merges 30d/31d)',
      transitions: [
        { test: (c) => c === '2', to: 'q_d_feb28', edgeLabel: '2', ruleDesc: 'Month 02 (Non-leap Feb: max 28 days)' },
        { test: (c) => c === '4' || c === '6' || c === '9', to: 'q_d_30', edgeLabel: '4,6,9', ruleDesc: (c) => `Month 0${c} (max 30 days)` },
        { test: (c) => c === '1' || c === '3' || c === '5' || c === '7' || c === '8', to: 'q_d_31', edgeLabel: '1,3,5,7,8', ruleDesc: (c) => `Month 0${c} (max 31 days)` }
      ]
    },
    q_m1x: {
      expectLabel: "'0', '1', or '2'",
      role: 'Shared month 10–12 (11 -> 30d; 10/12 -> 31d)',
      transitions: [
        { test: (c) => c === '1', to: 'q_d_30', edgeLabel: '1', ruleDesc: 'Month 11 (Nov: max 30 days)' },
        { test: (c) => c === '0' || c === '2', to: 'q_d_31', edgeLabel: '0,2', ruleDesc: (c) => `Month 1${c} (max 31 days)` }
      ]
    },
    q_d_feb29: {
      expectLabel: "'0', '1', or '2'",
      role: 'Leap-year February day lead digit (01–29; rejects 3–9)',
      transitions: [
        { test: (c) => c === '0', to: 'q_d0', edgeLabel: '0', ruleDesc: "Leap Feb day lead '0' (01–09)" },
        { test: (c) => c === '1' || c === '2', to: 'q_d12', edgeLabel: '1,2', ruleDesc: (c) => `Leap Feb day lead '${c}' (10–29)` }
      ]
    },
    q_d_feb28: {
      expectLabel: "'0', '1', or '2'",
      role: 'Non-leap-year February day lead digit (01–28; 2 -> q_d28)',
      transitions: [
        { test: (c) => c === '0', to: 'q_d0', edgeLabel: '0', ruleDesc: "Non-leap Feb day lead '0' (01–09)" },
        { test: (c) => c === '1', to: 'q_d12', edgeLabel: '1', ruleDesc: "Non-leap Feb day lead '1' (10–19)" },
        { test: (c) => c === '2', to: 'q_d28', edgeLabel: '2', ruleDesc: "Non-leap Feb day lead '2' (20–28 only)" }
      ]
    },
    q_d_30: {
      expectLabel: "'0', '1', '2', or '3'",
      role: '30-day month day lead digit (01–30; rejects 4–9)',
      transitions: [
        { test: (c) => c === '0', to: 'q_d0', edgeLabel: '0', ruleDesc: "30d-month day lead '0' (01–09)" },
        { test: (c) => c === '1' || c === '2', to: 'q_d12', edgeLabel: '1,2', ruleDesc: (c) => `30d-month day lead '${c}' (10–29)` },
        { test: (c) => c === '3', to: 'q_d30', edgeLabel: '3', ruleDesc: "30d-month day lead '3' (30 only)" }
      ]
    },
    q_d_31: {
      expectLabel: "'0', '1', '2', or '3'",
      role: '31-day month day lead digit (01–31; rejects 4–9)',
      transitions: [
        { test: (c) => c === '0', to: 'q_d0', edgeLabel: '0', ruleDesc: "31d-month day lead '0' (01–09)" },
        { test: (c) => c === '1' || c === '2', to: 'q_d12', edgeLabel: '1,2', ruleDesc: (c) => `31d-month day lead '${c}' (10–29)` },
        { test: (c) => c === '3', to: 'q_d31', edgeLabel: '3', ruleDesc: "31d-month day lead '3' (30–31)" }
      ]
    },
    q_d0: {
      expectLabel: '[1-9]',
      role: 'Day digit 2 after 0 (01–09; rejects 00)',
      transitions: [{ test: isDigit1to9, to: 'q_sep2', edgeLabel: '1–9', ruleDesc: (c) => `Day 0${c} valid` }]
    },
    q_d12: {
      expectLabel: '[0-9]',
      role: 'Day digit 2 after 1 or 2 (10–29 / 10–19)',
      transitions: [{ test: isDigit, to: 'q_sep2', edgeLabel: '0–9', ruleDesc: 'Day valid' }]
    },
    q_d28: {
      expectLabel: '[0-8]',
      role: 'Non-leap Feb day digit 2 after 2 (20–28 only; rejects 9 / Feb 29)',
      transitions: [{ test: isDigit0to8, to: 'q_sep2', edgeLabel: '0–8', ruleDesc: (c) => `Non-leap Feb day 2${c} valid` }]
    },
    q_d30: {
      expectLabel: "'0'",
      role: 'Day digit 2 after 3 in 30-day month (30 only; rejects 31)',
      transitions: [{ test: (c) => c === '0', to: 'q_sep2', edgeLabel: '0', ruleDesc: 'Day 30 valid (30-day month)' }]
    },
    q_d31: {
      expectLabel: "'0' or '1'",
      role: 'Day digit 2 after 3 in 31-day month (30–31)',
      transitions: [{ test: isDigit0to1, to: 'q_sep2', edgeLabel: '0–1', ruleDesc: (c) => `Day 3${c} valid (31-day month)` }]
    },
    q_sep2: {
      expectLabel: "'-'",
      role: 'Calendar date valid; expects second hyphen separator',
      transitions: [{ test: (c) => c === '-', to: 'q_c1', edgeLabel: '-', ruleDesc: "Second '-' separator" }]
    },
    q_c1: {
      expectLabel: "'0'",
      role: 'Category digit 1 of 2 (01–05; must start with 0)',
      transitions: [{ test: (c) => c === '0', to: 'q_c2', edgeLabel: '0', ruleDesc: "Category lead '0'" }]
    },
    q_c2: {
      expectLabel: '[1-5]',
      role: 'Category digit 2 of 2 (01–05 only)',
      transitions: [{ test: isDigit1to5, to: 'q_sep3', edgeLabel: '1–5', ruleDesc: (c) => `Category ${CATEGORY_NAMES[c]}` }]
    },
    q_sep3: {
      expectLabel: "'-'",
      role: 'Category valid; expects third hyphen separator',
      transitions: [{ test: (c) => c === '-', to: 'q_s1', edgeLabel: '-', ruleDesc: "Third '-' separator" }]
    },
    q_s1: {
      expectLabel: '[0-9]',
      role: 'Sequence digit 1 of 4 (branches on 0 vs 1–9 to reject 0000)',
      transitions: [
        { test: (c) => c === '0', to: 'q_s1z', edgeLabel: '0', ruleDesc: 'Seq digit 1 is 0 (zeros so far: 0)' },
        { test: isDigit1to9, to: 'q_s2n', edgeLabel: '1–9', ruleDesc: 'Seq digit 1 in [1-9] (non-zero seen)' }
      ]
    },
    q_s1z: {
      expectLabel: '[0-9]',
      role: 'Sequence digit 2 of 4 (prefix 0)',
      transitions: [
        { test: (c) => c === '0', to: 'q_s2z', edgeLabel: '0', ruleDesc: 'Seq digit 2 is 0 (zeros so far: 00)' },
        { test: isDigit1to9, to: 'q_s3n', edgeLabel: '1–9', ruleDesc: 'Seq digit 2 in [1-9] (non-zero seen)' }
      ]
    },
    q_s2n: {
      expectLabel: '[0-9]',
      role: 'Sequence digit 2 of 4 (non-zero already seen)',
      transitions: [{ test: isDigit, to: 'q_s3n', edgeLabel: '0–9', ruleDesc: 'Seq digit 2 [0-9] (non-zero seen)' }]
    },
    q_s2z: {
      expectLabel: '[0-9]',
      role: 'Sequence digit 3 of 4 (prefix 00)',
      transitions: [
        { test: (c) => c === '0', to: 'q_s3z', edgeLabel: '0', ruleDesc: 'Seq digit 3 is 0 (zeros so far: 000)' },
        { test: isDigit1to9, to: 'q_s4n', edgeLabel: '1–9', ruleDesc: 'Seq digit 3 in [1-9] (non-zero seen)' }
      ]
    },
    q_s3n: {
      expectLabel: '[0-9]',
      role: 'Sequence digit 3 of 4 (non-zero already seen)',
      transitions: [{ test: isDigit, to: 'q_s4n', edgeLabel: '0–9', ruleDesc: 'Seq digit 3 [0-9] (non-zero seen)' }]
    },
    q_s3z: {
      expectLabel: '[1-9]',
      role: 'Sequence digit 4 of 4 after 000 (rejects 0 to forbid 0000)',
      transitions: [{ test: isDigit1to9, to: 'q_acc', edgeLabel: '1–9', ruleDesc: 'Seq 0001–0009 valid (non-zero final digit)' }]
    },
    q_s4n: {
      expectLabel: '[0-9]',
      role: 'Sequence digit 4 of 4 (non-zero already seen)',
      transitions: [{ test: isDigit, to: 'q_acc', edgeLabel: '0–9', ruleDesc: 'Seq digit 4 [0-9] completes valid sequence' }]
    },
    q_acc: {
      expectLabel: 'EOF',
      role: 'Accepting state (F); any extra character traps to q_dead',
      transitions: []
    },
    q_dead: {
      expectLabel: 'none (trap)',
      role: 'Trap/dead state; absorbs all remaining characters',
      transitions: []
    }
  };

  function formatCharDisplay(ch) {
    if (ch === ' ') return '␣';
    if (ch === '\t') return '⇥';
    return ch;
  }

  function formatCharVerbose(ch) {
    if (ch === ' ') return "' ' (space)";
    if (ch === '\t') return "'\\t' (tab)";
    return `'${ch}'`;
  }

  function getStateSub(stateId) {
    if (stateId === 'q0') return '0';
    return stateId.startsWith('q_') ? stateId.slice(2) : stateId;
  }

  const STATE_TOKEN_RE = /\b(q0|q_[A-Za-z0-9_]+)\b/g;

  function setRichStateText(el, text) {
    if (!el) return;
    const frag = document.createDocumentFragment();
    let lastIdx = 0;
    STATE_TOKEN_RE.lastIndex = 0;
    let match;
    while ((match = STATE_TOKEN_RE.exec(text)) !== null) {
      if (match.index > lastIdx) {
        frag.appendChild(document.createTextNode(text.slice(lastIdx, match.index)));
      }
      frag.appendChild(document.createTextNode('q'));
      const sub = document.createElement('sub');
      sub.textContent = getStateSub(match[1]);
      frag.appendChild(sub);
      lastIdx = STATE_TOKEN_RE.lastIndex;
    }
    if (lastIdx < text.length) {
      frag.appendChild(document.createTextNode(text.slice(lastIdx)));
    }
    el.replaceChildren(frag);
  }

  function delta(currentState, ch) {
    const spec = STATE_SPECS[currentState];

    if (currentState === 'q_dead') {
      return {
        nextState: 'q_dead',
        isValidStep: false,
        isTrapEntry: false,
        isDeadLoop: true,
        ruleText: `Dead loop: trapped in q_dead on ${formatCharVerbose(ch)}`
      };
    }

    if (currentState === 'q_acc') {
      return {
        nextState: 'q_dead',
        isValidStep: false,
        isTrapEntry: true,
        isDeadLoop: false,
        expectedLabel: 'end of input',
        ruleText: `Overflow: extra char ${formatCharVerbose(ch)} after accepting state q_acc -> q_dead`
      };
    }

    for (const rule of spec.transitions) {
      if (rule.test(ch)) {
        const desc = typeof rule.ruleDesc === 'function' ? rule.ruleDesc(ch) : rule.ruleDesc;
        return {
          nextState: rule.to,
          isValidStep: true,
          isTrapEntry: false,
          isDeadLoop: false,
          expectedLabel: spec.expectLabel,
          ruleText: `${desc} -> ${rule.to}`
        };
      }
    }

    if (currentState === 'q_s3z' && ch === '0') {
      return {
        nextState: 'q_dead',
        isValidStep: false,
        isTrapEntry: true,
        isDeadLoop: false,
        expectedLabel: '[1-9] (0000 rejected)',
        ruleText: "Rejected '0000': expected [1-9] at final sequence digit, got '0' -> q_dead"
      };
    }

    if (currentState === 'q_d28' && ch === '9') {
      return {
        nextState: 'q_dead',
        isValidStep: false,
        isTrapEntry: true,
        isDeadLoop: false,
        expectedLabel: '[0-8] (non-leap Feb max 28)',
        ruleText: "Invalid non-leap Feb 29: expected '0'–'8', got '9' -> q_dead"
      };
    }

    if (currentState === 'q_d_feb29' && ch >= '3' && ch <= '9') {
      return {
        nextState: 'q_dead',
        isValidStep: false,
        isTrapEntry: true,
        isDeadLoop: false,
        expectedLabel: "'0', '1', or '2' (leap Feb max 29)",
        ruleText: `Invalid leap Feb day: expected '0'–'2', got ${formatCharVerbose(ch)} (max 29) -> q_dead`
      };
    }

    if (currentState === 'q_d_feb28' && ch >= '3' && ch <= '9') {
      return {
        nextState: 'q_dead',
        isValidStep: false,
        isTrapEntry: true,
        isDeadLoop: false,
        expectedLabel: "'0', '1', or '2' (non-leap Feb max 28)",
        ruleText: `Invalid non-leap Feb day: expected '0'–'2', got ${formatCharVerbose(ch)} (max 28) -> q_dead`
      };
    }

    if (currentState === 'q_d30' && ch === '1') {
      return {
        nextState: 'q_dead',
        isValidStep: false,
        isTrapEntry: true,
        isDeadLoop: false,
        expectedLabel: "'0' (30-day month max 30)",
        ruleText: "Invalid 30-day month date: day '31' not allowed (expected '0', got '1') -> q_dead"
      };
    }

    return {
      nextState: 'q_dead',
      isValidStep: false,
      isTrapEntry: true,
      isDeadLoop: false,
      expectedLabel: spec.expectLabel,
      ruleText: `Mismatch: expected ${spec.expectLabel}, got ${formatCharVerbose(ch)} -> q_dead`
    };
  }

  function getEarlyHaltReason(state) {
    const spec = STATE_SPECS[state];
    switch (state) {
      case 'q0': return "Halted at q0: empty input; expected channel (SH, FB, TK, WK, or LZ)";
      case 'q_S':
      case 'q_F':
      case 'q_T':
      case 'q_W':
      case 'q_L':
        return `Halted at ${state}: incomplete channel code; expected ${spec.expectLabel}`;
      case 'q_ch':
        return "Halted at q_ch: expected '-' after channel code";
      case 'q_y1':
      case 'q_y_even':
      case 'q_y_odd':
        return `Halted at ${state}: incomplete year (YY); expected ${spec.expectLabel}`;
      case 'q_m1_L':
      case 'q_m1_N':
      case 'q_m0_L':
      case 'q_m0_N':
      case 'q_m1x':
        return `Halted at ${state}: incomplete month (MM); expected ${spec.expectLabel}`;
      case 'q_d_feb29':
      case 'q_d_feb28':
      case 'q_d_30':
      case 'q_d_31':
      case 'q_d0':
      case 'q_d12':
      case 'q_d28':
      case 'q_d30':
      case 'q_d31':
        return `Halted at ${state}: incomplete day (DD); expected ${spec.expectLabel}`;
      case 'q_sep2':
        return "Halted at q_sep2: expected '-' after date (YYMMDD)";
      case 'q_c1':
      case 'q_c2':
        return `Halted at ${state}: incomplete category (01–05); expected ${spec.expectLabel}`;
      case 'q_sep3':
        return "Halted at q_sep3: expected '-' after category code";
      case 'q_s1':
        return "Halted at q_s1: missing 4-digit sequence (0001–9999)";
      case 'q_s1z':
      case 'q_s2n':
        return `Halted at ${state}: incomplete sequence; expected 3 more digits (got 1 of 4)`;
      case 'q_s2z':
      case 'q_s3n':
        return `Halted at ${state}: incomplete sequence; expected 2 more digits (got 2 of 4)`;
      case 'q_s3z':
      case 'q_s4n':
        return `Halted at ${state}: incomplete sequence; expected 1 more digit (got 3 of 4)`;
      default:
        return `Halted at non-accepting state ${state}`;
    }
  }

  // Shared 37-state DFA batch evaluator (used by the MSME homepage)
  function evaluateOrderCode(inputStr) {
    let currentState = START_STATE;
    let trapInfo = null;

    for (let idx = 0; idx < inputStr.length; idx++) {
      const ch = inputStr[idx];
      const res = delta(currentState, ch);
      if (res.isTrapEntry && !trapInfo) {
        trapInfo = { index: idx, fromState: currentState, char: ch, expected: res.expectedLabel };
      }
      currentState = res.nextState;
    }

    return {
      accepted: ACCEPT_STATES.has(currentState),
      finalState: currentState,
      trapInfo
    };
  }

  // Translates exact 37-state DFA outcomes into short, plain-English MSME feedback
  function getPlainMsmeMessage(inputStr, evalRes) {
    if (inputStr.length === 0) {
      return {
        status: 'rejected',
        title: 'Invalid Order Code',
        reason: 'Please enter an order code.'
      };
    }

    if (evalRes.accepted) {
      const chCode = inputStr.slice(0, 2);
      const yy = inputStr.slice(3, 5);
      const mm = parseInt(inputStr.slice(5, 7), 10);
      const dd = parseInt(inputStr.slice(7, 9), 10);
      const catDigit = inputStr[11];
      const seq = inputStr.slice(13, 17);
      return {
        status: 'accepted',
        title: 'Valid Order Code',
        reason: `${CHANNEL_NAMES[chCode]} · ${MONTH_SHORT[mm]} ${dd}, 20${yy} · ${CATEGORY_SHORT[catDigit]} · Order #${seq}`
      };
    }

    // Trapped in q_dead
    if (evalRes.finalState === 'q_dead' && evalRes.trapInfo) {
      const { fromState, char, index } = evalRes.trapInfo;
      let reason = `Invalid character '${formatCharDisplay(char)}' at position ${index + 1}.`;

      if (fromState === 'q_acc') {
        reason = 'Code is too long — must be exactly 17 characters.';
      } else if (['q0', 'q_S', 'q_F', 'q_T', 'q_W', 'q_L'].includes(fromState)) {
        reason = 'Invalid channel code — use SH, FB, TK, WK, or LZ.';
      } else if (fromState === 'q_ch') {
        reason = "Missing hyphen '-' after the channel code.";
      } else if (['q_y1', 'q_y_even', 'q_y_odd'].includes(fromState)) {
        reason = 'Invalid year — use 2 digits (00–99).';
      } else if (['q_m1_L', 'q_m1_N', 'q_m0_L', 'q_m0_N', 'q_m1x'].includes(fromState)) {
        reason = 'Invalid month — use 01 to 12.';
      } else if (fromState === 'q_d28' && char === '9') {
        const yy = inputStr.slice(3, 5);
        reason = `Feb 29 is not valid in 20${yy} (not a leap year).`;
      } else if (fromState === 'q_d_feb29' || fromState === 'q_d_feb28') {
        reason = 'Invalid day for February (max 29 in leap years, 28 otherwise).';
      } else if (fromState === 'q_d30' && char === '1') {
        reason = 'That month only has 30 days (day 31 is invalid).';
      } else if (fromState === 'q_d0' && char === '0') {
        reason = 'Day cannot be 00 — use 01 to 31.';
      } else if (['q_d_30', 'q_d_31', 'q_d0', 'q_d12', 'q_d28', 'q_d30', 'q_d31'].includes(fromState)) {
        reason = 'Invalid day for that month.';
      } else if (fromState === 'q_sep2') {
        reason = "Missing hyphen '-' after the date.";
      } else if (fromState === 'q_c1' || fromState === 'q_c2') {
        reason = 'Invalid category — use 01 to 05.';
      } else if (fromState === 'q_sep3') {
        reason = "Missing hyphen '-' after the category.";
      } else if (fromState === 'q_s3z' && char === '0') {
        reason = 'Order number cannot be 0000 — use 0001 to 9999.';
      } else if (['q_s1', 'q_s1z', 'q_s2z', 'q_s3z', 'q_s2n', 'q_s3n', 'q_s4n'].includes(fromState)) {
        reason = 'Order number must be 4 digits (0001–9999).';
      }

      return { status: 'rejected', title: 'Invalid Order Code', reason };
    }

    // Halted early before reaching q_acc (incomplete code)
    const st = evalRes.finalState;
    let reason = 'Code is incomplete — must be 17 characters (CC-YYMMDD-KK-NNNN).';
    if (['q_S', 'q_F', 'q_T', 'q_W', 'q_L'].includes(st)) {
      reason = 'Incomplete channel code — use SH, FB, TK, WK, or LZ.';
    } else if (['q_ch', 'q_y1', 'q_y_even', 'q_y_odd', 'q_m1_L', 'q_m1_N', 'q_m0_L', 'q_m0_N', 'q_m1x', 'q_d_feb29', 'q_d_feb28', 'q_d_30', 'q_d_31', 'q_d0', 'q_d12', 'q_d28', 'q_d30', 'q_d31'].includes(st)) {
      reason = 'Incomplete date — expected YYMMDD (e.g., 261201).';
    } else if (['q_sep2', 'q_c1', 'q_c2'].includes(st)) {
      reason = 'Incomplete category — expected 01 to 05 after the date.';
    } else if (['q_sep3', 'q_s1', 'q_s1z', 'q_s2z', 'q_s3z', 'q_s2n', 'q_s3n', 'q_s4n'].includes(st)) {
      reason = 'Incomplete order number — expected 4 digits (0001–9999).';
    }

    return { status: 'rejected', title: 'Invalid Order Code', reason };
  }

  function updateStamp(stampEl, status) {
    if (!stampEl) return;
    if (status === 'accepted' || status === 'rejected') {
      const nextText = status === 'accepted' ? 'VERIFIED' : 'REJECTED';
      const changed = stampEl.hidden || stampEl.textContent !== nextText;
      stampEl.textContent = nextText;
      stampEl.setAttribute('data-status', status);
      stampEl.hidden = false;
      if (changed) {
        stampEl.classList.remove('is-pop');
        void stampEl.offsetWidth;
        stampEl.classList.add('is-pop');
      }
    } else {
      stampEl.hidden = true;
      stampEl.classList.remove('is-pop');
    }
  }

  // =========================================================================
  // 1b. Plain MSME Homepage Controller (index.html)
  // =========================================================================
  function initMsmePage() {
    const form = document.getElementById('msme-form');
    const input = document.getElementById('msme-input');
    const resultBox = document.getElementById('msme-result');
    const resultStamp = document.getElementById('msme-stamp');
    const resultIcon = document.getElementById('msme-result-icon');
    const resultTitle = document.getElementById('msme-result-title');
    const resultReason = document.getElementById('msme-result-reason');
    const solutionLink = document.getElementById('msme-solution-link');
    const navSolutionLink = document.getElementById('nav-solution-link');

    function syncSolutionHref(rawVal) {
      const href = rawVal ? `solution.html?code=${encodeURIComponent(rawVal)}` : 'solution.html';
      if (solutionLink) solutionLink.setAttribute('href', href);
      if (navSolutionLink) navSolutionLink.setAttribute('href', href);
    }

    function runCheck() {
      const val = input.value;
      const evalRes = evaluateOrderCode(val);
      const msg = getPlainMsmeMessage(val, evalRes);

      resultBox.hidden = false;
      resultBox.setAttribute('data-status', msg.status);
      resultIcon.textContent = msg.status === 'accepted' ? '✓' : '✕';
      resultTitle.textContent = msg.title;
      resultReason.textContent = msg.reason;
      updateStamp(resultStamp, msg.status);

      if (solutionLink) {
        solutionLink.textContent = msg.status === 'accepted'
          ? 'View step-by-step DFA solution →'
          : 'See why step-by-step in DFA Solution →';
      }
      syncSolutionHref(val);
    }

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      runCheck();
    });

    input.addEventListener('input', () => {
      syncSolutionHref(input.value);
      if (input.value.length === 0) {
        resultBox.hidden = true;
      }
    });

    // Optional prefill if navigated back with ?code=...
    const params = new URLSearchParams(window.location.search);
    const initialCode = params.get('code');
    if (initialCode !== null) {
      input.value = initialCode;
      runCheck();
    }
  }

  // =========================================================================
  // 2. SVG Diagram Geometry & Static Construction (viewBox 1160 x 886)
  // =========================================================================
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const NODE_RADIUS = 17;
  const ACCEPT_OUTER_RADIUS = 22;

  const CAPSULE_WIDTHS = {
    q_y_even: 70,
    q_y_odd: 66,
    q_m1_L: 64,
    q_m1_N: 64,
    q_m0_L: 64,
    q_m0_N: 64,
    q_m1x: 56,
    q_d_feb29: 78,
    q_d_feb28: 78,
    q_d_30: 62,
    q_d_31: 62,
    q_sep2: 64,
    q_sep3: 64,
    q_dead: 64
  };

  function getNodeGeom(stateId) {
    if (stateId === 'q_dead') {
      return { shape: 'rect', w: 64, h: 38, rx: 19 };
    }
    if (CAPSULE_WIDTHS[stateId]) {
      return { shape: 'rect', w: CAPSULE_WIDTHS[stateId], h: 30, rx: 15 };
    }
    if (stateId === 'q_acc') {
      return { shape: 'circle', r: 18, outerR: ACCEPT_OUTER_RADIUS };
    }
    return { shape: 'circle', r: NODE_RADIUS, outerR: NODE_RADIUS };
  }

  function rayExitDist(geom, ux, uy) {
    if (geom.shape === 'circle') {
      return geom.outerR;
    }
    const hw = geom.w / 2;
    const hh = geom.h / 2;
    const r = geom.rx;
    const ax = Math.abs(ux);
    const ay = Math.abs(uy);
    const tx = ax > 1e-6 ? hw / ax : Infinity;
    const ty = ay > 1e-6 ? hh / ay : Infinity;
    const tBox = Math.min(tx, ty);
    const px = ax * tBox;
    const py = ay * tBox;
    const cx = hw - r;
    const cy = hh - r;
    if (px > cx && py > cy) {
      const b = -(cx * ax + cy * ay);
      const c = cx * cx + cy * cy - r * r;
      return -b + Math.sqrt(Math.max(0, b * b - c));
    }
    return tBox;
  }

  const NODE_POS = {
    // Row 1: 5 Channels + Leap-Year Year Classification
    q0:       { x: 92,   y: 132, row: 1 },
    q_S:      { x: 256,  y: 50,  row: 1, stack: 'chan' },
    q_F:      { x: 256,  y: 91,  row: 1, stack: 'chan' },
    q_T:      { x: 256,  y: 132, row: 1, stack: 'chan' },
    q_W:      { x: 256,  y: 173, row: 1, stack: 'chan' },
    q_L:      { x: 256,  y: 214, row: 1 },
    q_ch:     { x: 424,  y: 132, row: 1 },
    q_y1:     { x: 556,  y: 132, row: 1 },
    q_y_even: { x: 748,  y: 82,  row: 1, stack: 'yeven' },
    q_y_odd:  { x: 748,  y: 184, row: 1 },
    q_m1_L:   { x: 1012, y: 82,  row: 1, stack: 'm1l' },
    q_m1_N:   { x: 1012, y: 184, row: 1 },

    // Row 2: Month 2nd Digit -> 4 Day-Cap Classes -> 5 Day 2nd-Digit States -> Sep2
    q_m0_L:    { x: 132,  y: 356, row: 2, stack: 'm0' },
    q_m0_N:    { x: 132,  y: 434, row: 2, stack: 'm0' },
    q_m1x:     { x: 132,  y: 548, row: 2 },
    q_d_feb29: { x: 436,  y: 356, row: 2, stack: 'dcap' },
    q_d_feb28: { x: 436,  y: 434, row: 2, stack: 'dcap' },
    q_d_30:    { x: 436,  y: 514, row: 2, stack: 'dcap' },
    q_d_31:    { x: 436,  y: 584, row: 2 },
    q_d0:      { x: 768,  y: 348, row: 2, stack: 'dd' },
    q_d12:     { x: 768,  y: 400, row: 2, stack: 'dd' },
    q_d28:     { x: 768,  y: 456, row: 2, stack: 'dd' },
    q_d30:     { x: 768,  y: 522, row: 2, stack: 'dd' },
    q_d31:     { x: 768,  y: 592, row: 2 },
    q_sep2:    { x: 1022, y: 456, row: 2 },

    // Row 3: Category (01-05) + Sep3 (-) + Sequence (0001-9999) + Accept
    q_c1:   { x: 92,   y: 716, row: 3 },
    q_c2:   { x: 212,  y: 716, row: 3 },
    q_sep3: { x: 334,  y: 716, row: 3 },
    q_s1:   { x: 468,  y: 716, row: 3 },
    q_s2n:  { x: 604,  y: 684, row: 3, track: 'top' },
    q_s3n:  { x: 746,  y: 684, row: 3, track: 'top' },
    q_s4n:  { x: 888,  y: 684, row: 3, track: 'top' },
    q_s1z:  { x: 604,  y: 750, row: 3, track: 'bottom' },
    q_s2z:  { x: 746,  y: 750, row: 3, track: 'bottom' },
    q_s3z:  { x: 888,  y: 750, row: 3, track: 'bottom' },
    q_acc:  { x: 1064, y: 716, row: 3 },

    // Row 4: Trap State
    q_dead: { x: 580,  y: 870, row: 4 }
  };

  function svgEl(tag, attrs = {}) {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      el.setAttribute(k, String(v));
    }
    return el;
  }

  const edgeElements = new Map();
  const nodeElements = new Map();

  function addEdge(edgesLayer, from, to, label, opts = {}) {
    const p1 = NODE_POS[from];
    const p2 = NODE_POS[to];
    const g1 = getNodeGeom(from);
    const g2 = getNodeGeom(to);

    let pathD = '';
    let labelX = 0;
    let labelY = 0;

    if (opts.customPath) {
      pathD = opts.customPath;
      labelX = opts.labelX;
      labelY = opts.labelY;
    } else {
      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const dist = Math.hypot(dx, dy);
      const ux = dx / dist;
      const uy = dy / dist;

      const r1 = rayExitDist(g1, ux, uy);
      const r2 = rayExitDist(g2, -ux, -uy);

      const x1 = p1.x + ux * r1;
      const y1 = p1.y + uy * r1;
      const x2 = p2.x - ux * (r2 + 2);
      const y2 = p2.y - uy * (r2 + 2);

      pathD = `M ${x1.toFixed(1)} ${y1.toFixed(1)} L ${x2.toFixed(1)} ${y2.toFixed(1)}`;
      const t = opts.labelT !== undefined ? opts.labelT : 0.5;
      labelX = x1 + (x2 - x1) * t;
      labelY = y1 + (y2 - y1) * t + (opts.labelDy || 0);
    }

    const edgeGroup = svgEl('g', { 'data-edge': `${from}->${to}` });
    const pathEl = svgEl('path', {
      d: pathD,
      class: opts.isStaticDead ? 'edge-path edge-dead-static' : 'edge-path',
      'marker-end': opts.isStaticDead ? 'url(#arrow-muted-dead)' : 'url(#arrow-default)'
    });

    const pillWidth = Math.max(17, label.length * 6.4 + 9);
    const pillBg = svgEl('rect', {
      x: (labelX - pillWidth / 2).toFixed(1),
      y: (labelY - 8).toFixed(1),
      width: pillWidth.toFixed(1),
      height: 16,
      rx: 3,
      class: 'edge-label-bg'
    });

    const textEl = svgEl('text', {
      x: labelX.toFixed(1),
      y: (labelY + 3.5).toFixed(1),
      class: opts.isStaticDead ? 'edge-label-muted' : 'edge-label',
      'text-anchor': 'middle'
    });
    textEl.textContent = label;

    edgeGroup.append(pathEl, pillBg, textEl);
    edgesLayer.appendChild(edgeGroup);

    edgeElements.set(`${from}->${to}`, {
      group: edgeGroup,
      path: pathEl,
      pillBg,
      textEl,
      isStaticDead: Boolean(opts.isStaticDead)
    });
  }

  function buildDiagram(onInspectState) {
    const edgesLayer = document.getElementById('svg-edges-layer');
    const nodesLayer = document.getElementById('svg-nodes-layer');

    // Start arrow into q0
    const startGroup = svgEl('g', { class: 'start-arrow-group' });
    startGroup.appendChild(svgEl('line', {
      x1: 22, y1: NODE_POS.q0.y, x2: NODE_POS.q0.x - NODE_RADIUS - 2, y2: NODE_POS.q0.y,
      class: 'edge-path is-visited',
      'marker-end': 'url(#arrow-visited)'
    }));
    const startText = svgEl('text', {
      x: 42, y: NODE_POS.q0.y - 9,
      class: 'edge-label-muted',
      'text-anchor': 'middle'
    });
    startText.textContent = 'start';
    startGroup.appendChild(startText);
    edgesLayer.appendChild(startGroup);

    // Row 1 Left: 5 Channels (Orthogonal fan-out at x=152, fan-in at x=362)
    addEdge(edgesLayer, 'q0', 'q_S', 'S', {
      customPath: 'M 109 132 L 144 132 Q 152 132 152 124 L 152 58 Q 152 50 160 50 L 237 50',
      labelX: 196,
      labelY: 50
    });
    addEdge(edgesLayer, 'q0', 'q_F', 'F', {
      customPath: 'M 109 132 L 144 132 Q 152 132 152 124 L 152 99 Q 152 91 160 91 L 237 91',
      labelX: 196,
      labelY: 91
    });
    addEdge(edgesLayer, 'q0', 'q_T', 'T', {
      customPath: 'M 109 132 L 237 132',
      labelX: 196,
      labelY: 132
    });
    addEdge(edgesLayer, 'q0', 'q_W', 'W', {
      customPath: 'M 109 132 L 144 132 Q 152 132 152 140 L 152 165 Q 152 173 160 173 L 237 173',
      labelX: 196,
      labelY: 173
    });
    addEdge(edgesLayer, 'q0', 'q_L', 'L', {
      customPath: 'M 109 132 L 144 132 Q 152 132 152 140 L 152 206 Q 152 214 160 214 L 237 214',
      labelX: 196,
      labelY: 214
    });

    addEdge(edgesLayer, 'q_S', 'q_ch', 'H', {
      customPath: 'M 273 50 L 354 50 Q 362 50 362 58 L 362 124 Q 362 132 370 132 L 405 132',
      labelX: 316,
      labelY: 50
    });
    addEdge(edgesLayer, 'q_F', 'q_ch', 'B', {
      customPath: 'M 273 91 L 354 91 Q 362 91 362 99 L 362 124 Q 362 132 370 132 L 405 132',
      labelX: 316,
      labelY: 91
    });
    addEdge(edgesLayer, 'q_T', 'q_ch', 'K', {
      customPath: 'M 273 132 L 405 132',
      labelX: 316,
      labelY: 132
    });
    addEdge(edgesLayer, 'q_W', 'q_ch', 'K', {
      customPath: 'M 273 173 L 354 173 Q 362 173 362 165 L 362 140 Q 362 132 370 132 L 405 132',
      labelX: 316,
      labelY: 173
    });
    addEdge(edgesLayer, 'q_L', 'q_ch', 'Z', {
      customPath: 'M 273 214 L 354 214 Q 362 214 362 206 L 362 140 Q 362 132 370 132 L 405 132',
      labelX: 316,
      labelY: 214
    });
    addEdge(edgesLayer, 'q_ch', 'q_y1', '-', {
      customPath: 'M 441 132 L 537 132',
      labelX: 489,
      labelY: 132
    });

    // Row 1 Right: Year Leap-Year Classification (Orthogonal split & 4 clean shelves)
    addEdge(edgesLayer, 'q_y1', 'q_y_even', '0,2,4,6,8', {
      customPath: 'M 573 132 L 594 132 Q 602 132 602 124 L 602 90 Q 602 82 610 82 L 711 82',
      labelX: 656,
      labelY: 82
    });
    addEdge(edgesLayer, 'q_y1', 'q_y_odd', '1,3,5,7,9', {
      customPath: 'M 573 132 L 594 132 Q 602 132 602 140 L 602 176 Q 602 184 610 184 L 713 184',
      labelX: 656,
      labelY: 184
    });
    addEdge(edgesLayer, 'q_y_even', 'q_m1_L', '0,4,8', {
      customPath: 'M 783 76 L 978 76',
      labelX: 874,
      labelY: 76
    });
    addEdge(edgesLayer, 'q_y_even', 'q_m1_N', '1,2,3,5,6,7,9', {
      customPath: 'M 783 91 L 800 91 Q 808 91 808 99 L 808 108 Q 808 116 816 116 L 930 116 Q 938 116 938 124 L 938 168 Q 938 176 946 176 L 978 176',
      labelX: 862,
      labelY: 116
    });
    addEdge(edgesLayer, 'q_y_odd', 'q_m1_L', '2,6', {
      customPath: 'M 781 177 L 800 177 Q 808 177 808 169 L 808 160 Q 808 152 816 152 L 908 152 Q 916 152 916 144 L 916 98 Q 916 90 924 90 L 978 90',
      labelX: 862,
      labelY: 152
    });
    addEdge(edgesLayer, 'q_y_odd', 'q_m1_N', '0,1,3,4,5,7,8,9', {
      customPath: 'M 781 190 L 978 190',
      labelX: 874,
      labelY: 190
    });

    // Wrap rails from Row 1 (q_m1_L, q_m1_N) -> Row 2 Col 1 (q_m0_L, q_m0_N, q_m1x)
    addEdge(edgesLayer, 'q_m1_L', 'q_m0_L', '0 (Leap 01–09)', {
      customPath: 'M 1044 82 L 1094 82 Q 1102 82 1102 90 L 1102 248 Q 1102 256 1094 256 L 140 256 Q 132 256 132 264 L 132 339',
      labelX: 390,
      labelY: 256
    });
    addEdge(edgesLayer, 'q_m1_N', 'q_m0_N', '0 (Non-Leap 01–09)', {
      customPath: 'M 1044 184 L 1074 184 Q 1082 184 1082 192 L 1082 266 Q 1082 274 1074 274 L 62 274 Q 54 274 54 282 L 54 426 Q 54 434 62 434 L 98 434',
      labelX: 590,
      labelY: 274
    });
    addEdge(edgesLayer, 'q_m1_L', 'q_m1x', '1 (Shared 10–12)', {
      customPath: 'M 1042 90 L 1054 90 Q 1062 90 1062 98 L 1062 284 Q 1062 292 1054 292 L 42 292 Q 34 292 34 300 L 34 540 Q 34 548 42 548 L 102 548',
      labelX: 815,
      labelY: 292
    });
    addEdge(edgesLayer, 'q_m1_N', 'q_m1x', '1 (Shared 10–12)', {
      customPath: 'M 1042 192 L 1054 192 Q 1062 192 1062 200 L 1062 284 Q 1062 292 1054 292 L 42 292 Q 34 292 34 300 L 34 540 Q 34 548 42 548 L 102 548',
      labelX: 815,
      labelY: 292
    });

    // Row 2 Col 1 -> Col 2 (Clean orthogonal bus routing; direct Feb lanes)
    addEdge(edgesLayer, 'q_m0_L', 'q_d_feb29', '2 (Feb 29)', {
      customPath: 'M 164 356 L 395 356',
      labelX: 244,
      labelY: 356
    });
    addEdge(edgesLayer, 'q_m0_N', 'q_d_feb28', '2 (Feb 28)', {
      customPath: 'M 164 434 L 395 434',
      labelX: 244,
      labelY: 434
    });
    // Shared 30-day bus (4,6,9) at x=322 -> q_d_30
    addEdge(edgesLayer, 'q_m0_L', 'q_d_30', '4,6,9', {
      customPath: 'M 160 366 L 314 366 Q 322 366 322 374 L 322 500 Q 322 508 330 508 L 403 508',
      labelX: 364,
      labelY: 508
    });
    addEdge(edgesLayer, 'q_m0_N', 'q_d_30', '4,6,9', {
      customPath: 'M 160 444 L 314 444 Q 322 444 322 452 L 322 500 Q 322 508 330 508 L 403 508',
      labelX: 364,
      labelY: 508
    });
    // Shared 31-day bus (1,3,5,7,8) at x=294 -> q_d_31
    addEdge(edgesLayer, 'q_m0_L', 'q_d_31', '1,3,5,7,8', {
      customPath: 'M 132 371 L 132 384 Q 132 392 140 392 L 286 392 Q 294 392 294 400 L 294 570 Q 294 578 302 578 L 403 578',
      labelX: 352,
      labelY: 578
    });
    addEdge(edgesLayer, 'q_m0_N', 'q_d_31', '1,3,5,7,8', {
      customPath: 'M 132 449 L 132 462 Q 132 470 140 470 L 286 470 Q 294 470 294 478 L 294 570 Q 294 578 302 578 L 403 578',
      labelX: 352,
      labelY: 578
    });
    // Shared 10-12 (q_m1x) -> q_d_30 ('1') & q_d_31 ('0,2')
    addEdge(edgesLayer, 'q_m1x', 'q_d_30', '1', {
      customPath: 'M 160 542 L 210 542 Q 218 542 218 534 L 218 529 Q 218 521 226 521 L 403 521',
      labelX: 252,
      labelY: 521
    });
    addEdge(edgesLayer, 'q_m1x', 'q_d_31', '0,2', {
      customPath: 'M 160 554 L 210 554 Q 218 554 218 562 L 218 584 Q 218 592 226 592 L 403 592',
      labelX: 252,
      labelY: 592
    });

    // Row 2 Col 2 -> Col 3 (Orthogonal subway trunks for '0' and '1,2'; direct unique lanes)
    // Trunk A: '0' bus at x=548 -> q_d0 (y=348)
    addEdge(edgesLayer, 'q_d_feb29', 'q_d0', '0', {
      customPath: 'M 475 348 L 749 348',
      labelX: 682,
      labelY: 348
    });
    addEdge(edgesLayer, 'q_d_feb28', 'q_d0', '0', {
      customPath: 'M 475 424 L 540 424 Q 548 424 548 416 L 548 356 Q 548 348 556 348 L 749 348',
      labelX: 682,
      labelY: 348
    });
    addEdge(edgesLayer, 'q_d_30', 'q_d0', '0', {
      customPath: 'M 467 504 L 540 504 Q 548 504 548 496 L 548 356 Q 548 348 556 348 L 749 348',
      labelX: 682,
      labelY: 348
    });
    addEdge(edgesLayer, 'q_d_31', 'q_d0', '0', {
      customPath: 'M 467 574 L 540 574 Q 548 574 548 566 L 548 356 Q 548 348 556 348 L 749 348',
      labelX: 682,
      labelY: 348
    });

    // Trunk B: '1,2' bus at x=592 -> q_d12 (y=394)
    addEdge(edgesLayer, 'q_d_feb29', 'q_d12', '1,2', {
      customPath: 'M 475 364 L 584 364 Q 592 364 592 372 L 592 386 Q 592 394 600 394 L 750 394',
      labelX: 652,
      labelY: 394
    });
    addEdge(edgesLayer, 'q_d_30', 'q_d12', '1,2', {
      customPath: 'M 467 513 L 584 513 Q 592 513 592 505 L 592 402 Q 592 394 600 394 L 750 394',
      labelX: 652,
      labelY: 394
    });
    addEdge(edgesLayer, 'q_d_31', 'q_d12', '1,2', {
      customPath: 'M 467 583 L 584 583 Q 592 583 592 575 L 592 402 Q 592 394 600 394 L 750 394',
      labelX: 652,
      labelY: 394
    });

    // Distinct non-leap Feb '1' spur -> q_d12 (y=409)
    addEdge(edgesLayer, 'q_d_feb28', 'q_d12', '1', {
      customPath: 'M 475 434 L 622 434 Q 630 434 630 426 L 630 417 Q 630 409 638 409 L 751 409',
      labelX: 698,
      labelY: 409
    });

    // Direct unique day-ceiling lanes (Feb 28 -> q_d28, 30d -> q_d30, 31d -> q_d31)
    addEdge(edgesLayer, 'q_d_feb28', 'q_d28', '2', {
      customPath: 'M 475 444 L 622 444 Q 630 444 630 450 Q 630 456 638 456 L 749 456',
      labelX: 682,
      labelY: 456
    });
    addEdge(edgesLayer, 'q_d_30', 'q_d30', '3', {
      customPath: 'M 467 522 L 749 522',
      labelX: 682,
      labelY: 522
    });
    addEdge(edgesLayer, 'q_d_31', 'q_d31', '3', {
      customPath: 'M 467 592 L 749 592',
      labelX: 682,
      labelY: 592
    });

    // Row 2 Col 3 -> Col 4 (Orthogonal fan-in bus at x=948 -> q_sep2)
    addEdge(edgesLayer, 'q_d0', 'q_sep2', '1–9', {
      customPath: 'M 785 348 L 940 348 Q 948 348 948 356 L 948 448 Q 948 456 956 456 L 988 456',
      labelX: 876,
      labelY: 348
    });
    addEdge(edgesLayer, 'q_d12', 'q_sep2', '0–9', {
      customPath: 'M 785 400 L 940 400 Q 948 400 948 408 L 948 448 Q 948 456 956 456 L 988 456',
      labelX: 876,
      labelY: 400
    });
    addEdge(edgesLayer, 'q_d28', 'q_sep2', '0–8 (9→dead)', {
      customPath: 'M 785 456 L 988 456',
      labelX: 876,
      labelY: 456
    });
    addEdge(edgesLayer, 'q_d30', 'q_sep2', '0', {
      customPath: 'M 785 522 L 940 522 Q 948 522 948 514 L 948 464 Q 948 456 956 456 L 988 456',
      labelX: 876,
      labelY: 522
    });
    addEdge(edgesLayer, 'q_d31', 'q_sep2', '0–1', {
      customPath: 'M 785 592 L 940 592 Q 948 592 948 584 L 948 464 Q 948 456 956 456 L 988 456',
      labelX: 876,
      labelY: 592
    });

    // Wrap rail: q_sep2 -> q_c1
    addEdge(edgesLayer, 'q_sep2', 'q_c1', '-', {
      customPath: 'M 1022 471 L 1022 622 Q 1022 630 1014 630 L 100 630 Q 92 630 92 638 L 92 697',
      labelX: 555,
      labelY: 630
    });

    // Row 3: Category + Sequence ladder + Accept (Unified orthogonal schematic)
    addEdge(edgesLayer, 'q_c1', 'q_c2', '0', {
      customPath: 'M 109 716 L 193 716',
      labelX: 151,
      labelY: 716
    });
    addEdge(edgesLayer, 'q_c2', 'q_sep3', '1–5', {
      customPath: 'M 229 716 L 300 716',
      labelX: 265,
      labelY: 716
    });
    addEdge(edgesLayer, 'q_sep3', 'q_s1', '-', {
      customPath: 'M 366 716 L 449 716',
      labelX: 407,
      labelY: 716
    });

    // Sequence split bus at x=514
    addEdge(edgesLayer, 'q_s1', 'q_s2n', '1–9', {
      customPath: 'M 485 716 L 506 716 Q 514 716 514 708 L 514 692 Q 514 684 522 684 L 585 684',
      labelX: 550,
      labelY: 684
    });
    addEdge(edgesLayer, 'q_s1', 'q_s1z', '0', {
      customPath: 'M 485 716 L 506 716 Q 514 716 514 724 L 514 742 Q 514 750 522 750 L 585 750',
      labelX: 550,
      labelY: 750
    });

    addEdge(edgesLayer, 'q_s2n', 'q_s3n', '0–9', {
      customPath: 'M 621 684 L 727 684',
      labelX: 675,
      labelY: 684
    });
    addEdge(edgesLayer, 'q_s3n', 'q_s4n', '0–9', {
      customPath: 'M 763 684 L 869 684',
      labelX: 817,
      labelY: 684
    });

    addEdge(edgesLayer, 'q_s1z', 'q_s2z', '0', {
      customPath: 'M 621 750 L 727 750',
      labelX: 675,
      labelY: 750
    });
    addEdge(edgesLayer, 'q_s2z', 'q_s3z', '0', {
      customPath: 'M 763 750 L 869 750',
      labelX: 817,
      labelY: 750
    });

    // Clean orthogonal step-ups from zero track -> non-zero track
    addEdge(edgesLayer, 'q_s1z', 'q_s3n', '1–9', {
      customPath: 'M 604 733 L 604 724 Q 604 716 612 716 L 732 716 Q 740 716 740 708 L 740 701',
      labelX: 672,
      labelY: 716
    });
    addEdge(edgesLayer, 'q_s2z', 'q_s4n', '1–9', {
      customPath: 'M 752 734 L 752 724 Q 752 716 760 716 L 880 716 Q 888 716 888 708 L 888 703',
      labelX: 820,
      labelY: 716
    });

    // Sequence fan-in bus at x=994 -> q_acc
    addEdge(edgesLayer, 'q_s4n', 'q_acc', '0–9', {
      customPath: 'M 905 684 L 986 684 Q 994 684 994 692 L 994 708 Q 994 716 1002 716 L 1040 716',
      labelX: 948,
      labelY: 684
    });
    addEdge(edgesLayer, 'q_s3z', 'q_acc', '1–9', {
      customPath: 'M 905 750 L 986 750 Q 994 750 994 742 L 994 724 Q 994 716 1002 716 L 1040 716',
      labelX: 948,
      labelY: 750
    });

    // Explicit Dead-State Edges
    const pS3z = NODE_POS.q_s3z;
    const pAcc = NODE_POS.q_acc;
    const pDead = NODE_POS.q_dead;

    addEdge(edgesLayer, 'q_s3z', 'q_dead', '0 (rejects 0000)', {
      isStaticDead: true,
      customPath: `M ${pS3z.x} ${pS3z.y + NODE_RADIUS} L ${pS3z.x} 852 Q ${pS3z.x} 860 ${pS3z.x - 8} 860 L ${pDead.x + 31} 860`,
      labelX: 760,
      labelY: 860
    });

    addEdge(edgesLayer, 'q_acc', 'q_dead', 'Σ (extra)', {
      isStaticDead: true,
      customPath: `M ${pAcc.x} ${pAcc.y + ACCEPT_OUTER_RADIUS} L ${pAcc.x} 874 Q ${pAcc.x} 882 ${pAcc.x - 8} 882 L ${pDead.x + 30} 882`,
      labelX: 845,
      labelY: 882
    });

    addEdge(edgesLayer, 'q_dead', 'q_dead', 'Σ', {
      isStaticDead: true,
      customPath: `M ${pDead.x - 11} ${pDead.y + 19} C ${pDead.x - 28} ${pDead.y + 56}, ${pDead.x + 28} ${pDead.y + 56}, ${pDead.x + 11} ${pDead.y + 21}`,
      labelX: pDead.x,
      labelY: pDead.y + 52
    });

    // State nodes (circles for short IDs, stadium capsules for wide IDs)
    for (const stateId of STATES) {
      const pos = NODE_POS[stateId];
      const geom = getNodeGeom(stateId);
      const g = svgEl('g', {
        class: 'state-node',
        'data-state': stateId,
        tabindex: '0',
        role: 'button',
        'aria-label': `State ${stateId}: ${STATE_SPECS[stateId].role}`
      });

      if (stateId === 'q_acc') {
        g.appendChild(svgEl('circle', {
          cx: pos.x, cy: pos.y, r: ACCEPT_OUTER_RADIUS, class: 'state-circle-outer'
        }));
      }

      if (geom.shape === 'rect') {
        g.appendChild(svgEl('rect', {
          x: pos.x - geom.w / 2,
          y: pos.y - geom.h / 2,
          width: geom.w,
          height: geom.h,
          rx: geom.rx,
          class: 'state-shape'
        }));
      } else {
        g.appendChild(svgEl('circle', {
          cx: pos.x, cy: pos.y, r: geom.r, class: 'state-shape'
        }));
      }

      const label = svgEl('text', {
        x: pos.x,
        y: pos.y + 2.4,
        class: 'state-label',
        'text-anchor': 'middle'
      });
      label.appendChild(document.createTextNode('q'));
      const subSpan = svgEl('tspan', { class: 'state-label-sub', dy: '3' });
      subSpan.textContent = getStateSub(stateId);
      label.appendChild(subSpan);
      g.appendChild(label);

      g.addEventListener('click', () => onInspectState(stateId));
      g.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onInspectState(stateId);
        }
      });

      nodesLayer.appendChild(g);
      nodeElements.set(stateId, g);
    }
  }

  // =========================================================================
  // 3. Solution Page Controller (solution.html)
  // =========================================================================
  function initSolutionPage() {
  const dom = {
    input: document.getElementById('order-input'),
    inputLenMeta: document.getElementById('input-length-meta'),
    sampleBtns: Array.from(document.querySelectorAll('.sample-btn')),
    btnBack: document.getElementById('btn-back'),
    btnStep: document.getElementById('btn-step'),
    btnAutorun: document.getElementById('btn-autorun'),
    btnInstant: document.getElementById('btn-instant'),
    btnReset: document.getElementById('btn-reset'),
    speedSelect: document.getElementById('speed-select'),
    tapeStrip: document.getElementById('tape-strip'),
    cursorMeta: document.getElementById('cursor-meta'),
    traceTbody: document.getElementById('trace-tbody'),
    traceScroll: document.getElementById('trace-scroll'),
    traceCountMeta: document.getElementById('trace-count-meta'),
    verdictBanner: document.getElementById('verdict-banner'),
    verdictStamp: document.getElementById('verdict-stamp'),
    verdictLabel: document.getElementById('verdict-label'),
    verdictReason: document.getElementById('verdict-reason'),
    zoomVerdictBox: document.getElementById('zoom-verdict-box'),
    zoomVerdictStamp: document.getElementById('zoom-verdict-stamp'),
    zoomVerdictLabel: document.getElementById('zoom-verdict-label'),
    zoomVerdictReason: document.getElementById('zoom-verdict-reason'),
    stageFocusGrid: document.getElementById('stage-focus-grid'),
    btnZoomDiagram: document.getElementById('btn-zoom-diagram'),
    btnZoomLabel: document.getElementById('btn-zoom-label'),
    diagramActiveState: document.getElementById('diagram-active-state'),
    diagramExpectedInput: document.getElementById('diagram-expected-input'),
    diagramHint: document.getElementById('diagram-hint'),
    dynamicDeadLayer: document.getElementById('svg-dynamic-dead-layer'),
    formalDetails: document.querySelector('.panel-formal'),
    summaryToggle: document.querySelector('.summary-toggle')
  };

  const sim = {
    inputStr: dom.input.value,
    cursor: 0,
    currentState: START_STATE,
    visitedStates: new Set([START_STATE]),
    visitedEdges: new Set(),
    lastTransition: null,
    steps: [],
    cellStatuses: [],
    trapInfo: null,
    isFinished: false,
    verdictStatus: 'idle',
    verdictLabel: 'Ready',
    verdictReason: 'Initialized at start state q0. Step through or validate an order code.',
    autoTimer: null
  };

  // =========================================================================
  // 4. Simulation Engine Controls
  // =========================================================================
  function stopAutoRun() {
    if (sim.autoTimer !== null) {
      clearInterval(sim.autoTimer);
      sim.autoTimer = null;
    }
    dom.btnAutorun.textContent = 'Auto-Run';
    dom.btnAutorun.classList.remove('is-running');
  }

  function resetSimulation(newInputStr = dom.input.value) {
    stopAutoRun();
    sim.inputStr = newInputStr;
    sim.cursor = 0;
    sim.currentState = START_STATE;
    sim.visitedStates = new Set([START_STATE]);
    sim.visitedEdges = new Set();
    sim.lastTransition = null;
    sim.steps = [];
    sim.cellStatuses = Array.from({ length: sim.inputStr.length }, () => 'pending');
    sim.trapInfo = null;
    sim.isFinished = false;
    sim.verdictStatus = 'idle';
    sim.verdictLabel = 'Ready';
    sim.verdictReason = 'Initialized at start state q0. Step through or validate an order code.';
    if (dom.diagramHint) {
      dom.diagramHint.textContent = 'Click any state node to inspect its rule';
    }

    syncSampleHighlight();
    renderAll();
  }

  function finalizeAtEndOfInput() {
    sim.isFinished = true;
    stopAutoRun();

    if (ACCEPT_STATES.has(sim.currentState)) {
      sim.verdictStatus = 'accepted';
      sim.verdictLabel = 'ACCEPTED (Valid Order ID Format)';
      sim.verdictReason = `All ${sim.inputStr.length} characters consumed; halted in accepting state q_acc.`;
    } else if (sim.currentState === 'q_dead') {
      sim.verdictStatus = 'rejected';
      sim.verdictLabel = 'REJECTED';
      const t = sim.trapInfo;
      if (t && t.fromState === 'q_acc') {
        sim.verdictReason = `Trapped in q_dead at index ${t.index}: expected end of input, got ${formatCharVerbose(t.char)}`;
      } else if (t && t.fromState === 'q_s3z' && t.char === '0') {
        sim.verdictReason = `Trapped in q_dead at index ${t.index}: sequence '0000' is rejected (expected [1-9], got '0')`;
      } else if (t && t.fromState === 'q_d28' && t.char === '9') {
        sim.verdictReason = `Trapped in q_dead at index ${t.index}: Feb 29 is invalid in a non-leap year (expected [0-8], got '9')`;
      } else if (t && t.fromState === 'q_d_feb29' && t.char >= '3' && t.char <= '9') {
        sim.verdictReason = `Trapped in q_dead at index ${t.index}: invalid February day (max 29 in leap year), got '${t.char}'`;
      } else if (t && t.fromState === 'q_d_feb28' && t.char >= '3' && t.char <= '9') {
        sim.verdictReason = `Trapped in q_dead at index ${t.index}: invalid February day (max 28 in non-leap year), got '${t.char}'`;
      } else if (t && t.fromState === 'q_d30' && t.char === '1') {
        sim.verdictReason = `Trapped in q_dead at index ${t.index}: day '31' not valid for 30-day month`;
      } else if (t) {
        sim.verdictReason = `Trapped in q_dead at index ${t.index}: expected ${t.expected}, got ${formatCharVerbose(t.char)}`;
      } else {
        sim.verdictReason = 'Rejected in trap state q_dead.';
      }
    } else {
      sim.verdictStatus = 'rejected';
      sim.verdictLabel = 'REJECTED';
      sim.verdictReason = getEarlyHaltReason(sim.currentState);
    }
  }

  function stepOnce() {
    if (sim.isFinished) {
      return false;
    }

    if (sim.cursor >= sim.inputStr.length) {
      finalizeAtEndOfInput();
      renderAll();
      return false;
    }

    const idx = sim.cursor;
    const ch = sim.inputStr[idx];
    const fromState = sim.currentState;
    const result = delta(fromState, ch);
    const toState = result.nextState;

    sim.steps.push({
      stepNum: sim.steps.length + 1,
      index: idx,
      char: ch,
      fromState,
      toState,
      ruleText: result.ruleText,
      isTrapEntry: result.isTrapEntry,
      isAcceptArrival: toState === 'q_acc'
    });

    if (result.isValidStep) {
      sim.cellStatuses[idx] = 'valid';
      sim.visitedEdges.add(`${fromState}->${toState}`);
    } else if (result.isTrapEntry) {
      sim.cellStatuses[idx] = 'trap';
      sim.trapInfo = {
        index: idx,
        fromState,
        expected: result.expectedLabel,
        char: ch
      };
    } else {
      sim.cellStatuses[idx] = 'dead-after';
    }

    sim.currentState = toState;
    sim.visitedStates.add(toState);
    sim.lastTransition = {
      from: fromState,
      to: toState,
      char: ch,
      isValidStep: result.isValidStep,
      isTrapEntry: result.isTrapEntry,
      isDeadLoop: result.isDeadLoop
    };

    sim.cursor += 1;

    if (sim.cursor >= sim.inputStr.length) {
      finalizeAtEndOfInput();
    } else {
      sim.verdictStatus = 'running';
      if (sim.currentState === 'q_dead') {
        sim.verdictLabel = 'Trapped in q_dead';
        sim.verdictReason = `Trapped at index ${sim.trapInfo.index}: expected ${sim.trapInfo.expected}, got ${formatCharVerbose(sim.trapInfo.char)}.`;
      } else {
        sim.verdictLabel = 'Stepping';
        sim.verdictReason = `Read index ${idx} (${formatCharVerbose(ch)}): moved ${fromState} -> ${toState}.`;
      }
    }

    renderAll();
    return !sim.isFinished;
  }

  function startAutoRun() {
    if (sim.autoTimer !== null) {
      stopAutoRun();
      return;
    }
    if (sim.isFinished) {
      resetSimulation(dom.input.value);
    }
    const delay = Number(dom.speedSelect.value) || 320;
    dom.btnAutorun.textContent = 'Pause';
    dom.btnAutorun.classList.add('is-running');

    const canContinue = stepOnce();
    if (!canContinue) return;

    sim.autoTimer = setInterval(() => {
      const more = stepOnce();
      if (!more) {
        stopAutoRun();
      }
    }, delay);
  }

  function instantValidate() {
    stopAutoRun();
    if (sim.isFinished) {
      resetSimulation(dom.input.value);
    }
    if (sim.inputStr.length === 0) {
      finalizeAtEndOfInput();
      renderAll();
      return;
    }
    while (!sim.isFinished) {
      stepOnce();
    }
  }

  function stepBack() {
    stopAutoRun();
    if (sim.steps.length === 0) {
      if (sim.isFinished) {
        resetSimulation(sim.inputStr);
      }
      return;
    }

    const targetSteps = sim.steps.length - 1;
    const savedInput = sim.inputStr;
    resetSimulation(savedInput);
    for (let i = 0; i < targetSteps; i++) {
      stepOnce();
    }
  }

  function inspectState(stateId) {
    const spec = STATE_SPECS[stateId];
    if (dom.diagramHint) {
      setRichStateText(dom.diagramHint, `${stateId} (expects ${spec.expectLabel}): ${spec.role}`);
    }
  }

  function syncSampleHighlight() {
    for (const btn of dom.sampleBtns) {
      btn.classList.toggle('is-selected', btn.dataset.sample === sim.inputStr);
    }
  }

  // =========================================================================
  // 5. Rendering
  // =========================================================================
  function renderAll() {
    renderHeaderAndControls();
    renderTape();
    renderTraceTable();
    renderDiagram();
  }

  function renderHeaderAndControls() {
    dom.inputLenMeta.textContent = `${sim.inputStr.length} character${sim.inputStr.length === 1 ? '' : 's'}`;
    dom.verdictBanner.setAttribute('data-status', sim.verdictStatus);
    setRichStateText(dom.verdictLabel, sim.verdictLabel);
    setRichStateText(dom.verdictReason, sim.verdictReason);
    updateStamp(dom.verdictStamp, sim.verdictStatus);

    if (dom.zoomVerdictBox && dom.zoomVerdictLabel && dom.zoomVerdictReason) {
      dom.zoomVerdictBox.setAttribute('data-status', sim.verdictStatus);
      setRichStateText(dom.zoomVerdictLabel, sim.verdictLabel);
      setRichStateText(dom.zoomVerdictReason, sim.verdictReason);
      updateStamp(dom.zoomVerdictStamp, sim.verdictStatus);
    }

    const headText = sim.cursor < sim.inputStr.length
      ? `Head: index ${sim.cursor} · ${sim.currentState}`
      : `Head: EOF (${sim.inputStr.length}/${sim.inputStr.length}) · ${sim.currentState}`;
    setRichStateText(dom.cursorMeta, headText);

    if (dom.btnBack) {
      dom.btnBack.disabled = sim.steps.length === 0 && !sim.isFinished;
    }
    dom.btnStep.disabled = sim.isFinished;

    const spec = STATE_SPECS[sim.currentState];
    setRichStateText(dom.diagramActiveState, sim.currentState);
    dom.diagramExpectedInput.textContent = spec.expectLabel;
  }

  function renderTape() {
    const frag = document.createDocumentFragment();
    const len = sim.inputStr.length;

    for (let i = 0; i < len; i++) {
      const cell = document.createElement('div');
      cell.className = 'tape-cell';
      cell.setAttribute('role', 'listitem');

      const status = sim.cellStatuses[i];
      if (status === 'valid') cell.classList.add('is-valid');
      else if (status === 'trap') cell.classList.add('is-trap');
      else if (status === 'dead-after') cell.classList.add('is-dead-after');

      const isCursor = !sim.isFinished && i === sim.cursor;
      if (isCursor) cell.classList.add('is-cursor');

      const idxEl = document.createElement('span');
      idxEl.className = 'tape-idx';
      idxEl.textContent = String(i);

      const charEl = document.createElement('span');
      charEl.className = 'tape-char';
      charEl.textContent = formatCharDisplay(sim.inputStr[i]);
      charEl.title = `Index ${i}: ${formatCharVerbose(sim.inputStr[i])}`;

      const headEl = document.createElement('span');
      headEl.className = 'tape-head';
      headEl.textContent = isCursor ? '▲' : '·';

      cell.append(idxEl, charEl, headEl);
      frag.appendChild(cell);
    }

    const eofCell = document.createElement('div');
    eofCell.className = 'tape-cell tape-eof';
    eofCell.setAttribute('role', 'listitem');

    const atEof = sim.cursor === len;
    if (atEof && !sim.isFinished) {
      eofCell.classList.add('is-cursor');
    } else if (sim.isFinished) {
      eofCell.classList.add(sim.verdictStatus === 'accepted' ? 'is-accepted' : 'is-rejected');
    }

    const eofIdx = document.createElement('span');
    eofIdx.className = 'tape-idx';
    eofIdx.textContent = String(len);

    const eofChar = document.createElement('span');
    eofChar.className = 'tape-char';
    eofChar.textContent = 'EOF';

    const eofHead = document.createElement('span');
    eofHead.className = 'tape-head';
    eofHead.textContent = atEof ? '▲' : '·';

    eofCell.append(eofIdx, eofChar, eofHead);
    frag.appendChild(eofCell);

    dom.tapeStrip.replaceChildren(frag);
  }

  function statePillClass(stateId) {
    if (stateId === 'q_acc') return 'state-pill pill-accept';
    if (stateId === 'q_dead') return 'state-pill pill-dead';
    return 'state-pill';
  }

  function renderTraceTable() {
    dom.traceCountMeta.textContent = `${sim.steps.length} transition${sim.steps.length === 1 ? '' : 's'}`;

    if (sim.steps.length === 0) {
      const emptyRow = document.createElement('tr');
      emptyRow.className = 'trace-empty-row';
      const td = document.createElement('td');
      td.colSpan = 6;
      td.textContent = 'No transitions yet. Click Step Next, Auto-Run, or Instant Validate.';
      emptyRow.appendChild(td);
      dom.traceTbody.replaceChildren(emptyRow);
      return;
    }

    const frag = document.createDocumentFragment();
    sim.steps.forEach((step, idx) => {
      const tr = document.createElement('tr');
      const isLast = idx === sim.steps.length - 1;
      if (isLast) tr.classList.add('is-latest');
      if (step.isTrapEntry) tr.classList.add('is-trap-row');
      else if (step.isAcceptArrival && sim.verdictStatus === 'accepted' && isLast) {
        tr.classList.add('is-accept-row');
      }

      const tdStep = document.createElement('td');
      tdStep.className = 'col-mono';
      tdStep.textContent = String(step.stepNum);

      const tdIdx = document.createElement('td');
      tdIdx.className = 'col-mono';
      tdIdx.textContent = String(step.index);

      const tdChar = document.createElement('td');
      tdChar.className = 'col-mono';
      tdChar.textContent = formatCharVerbose(step.char);

      const tdFrom = document.createElement('td');
      const fromPill = document.createElement('span');
      fromPill.className = statePillClass(step.fromState);
      setRichStateText(fromPill, step.fromState);
      tdFrom.appendChild(fromPill);

      const tdTo = document.createElement('td');
      const toPill = document.createElement('span');
      toPill.className = statePillClass(step.toState);
      setRichStateText(toPill, step.toState);
      tdTo.appendChild(toPill);

      const tdRule = document.createElement('td');
      tdRule.className = 'col-rule';
      setRichStateText(tdRule, step.ruleText);

      tr.append(tdStep, tdIdx, tdChar, tdFrom, tdTo, tdRule);
      frag.appendChild(tr);
    });

    dom.traceTbody.replaceChildren(frag);
    dom.traceScroll.scrollTop = dom.traceScroll.scrollHeight;
  }

  function renderDiagram() {
    for (const [stateId, nodeEl] of nodeElements.entries()) {
      nodeEl.classList.remove('is-visited', 'is-active', 'is-accepted', 'is-dead-active', 'is-rejected-halt');

      if (sim.visitedStates.has(stateId) && stateId !== sim.currentState) {
        nodeEl.classList.add('is-visited');
      }

      if (stateId === sim.currentState) {
        if (sim.isFinished && sim.verdictStatus === 'accepted') {
          nodeEl.classList.add('is-accepted');
        } else if (stateId === 'q_dead') {
          nodeEl.classList.add('is-dead-active');
        } else if (sim.isFinished && sim.verdictStatus === 'rejected') {
          nodeEl.classList.add('is-rejected-halt');
        } else {
          nodeEl.classList.add('is-active');
        }
      }
    }

    const activeEdgeKey = sim.lastTransition
      ? `${sim.lastTransition.from}->${sim.lastTransition.to}`
      : null;

    const edgesLayer = document.getElementById('svg-edges-layer');
    const visitedToRaise = [];
    let activeToRaise = null;

    for (const [key, edgeObj] of edgeElements.entries()) {
      const { group, path, pillBg, textEl, isStaticDead } = edgeObj;
      path.classList.remove('is-visited', 'is-active', 'is-accept-edge', 'is-active-dead');
      pillBg.classList.remove('is-active', 'is-accept', 'is-dead');
      textEl.classList.remove('is-active', 'is-accept', 'is-dead');

      if (isStaticDead) {
        path.setAttribute('marker-end', 'url(#arrow-muted-dead)');
        const isZeroTrap = key === 'q_s3z->q_dead' && sim.trapInfo && sim.trapInfo.fromState === 'q_s3z';
        const isOverflowTrap = key === 'q_acc->q_dead' && sim.trapInfo && sim.trapInfo.fromState === 'q_acc';
        if (key === activeEdgeKey || isZeroTrap || isOverflowTrap) {
          path.classList.add('is-active-dead');
          path.setAttribute('marker-end', 'url(#arrow-dead)');
          pillBg.classList.add('is-dead');
          textEl.classList.add('is-dead');
          activeToRaise = group;
        }
        continue;
      }

      const isVisited = sim.visitedEdges.has(key);
      const isActive = key === activeEdgeKey;

      if (isActive) {
        const isAcceptEdge = sim.isFinished && sim.verdictStatus === 'accepted' && sim.lastTransition.to === 'q_acc';
        if (isAcceptEdge) {
          path.classList.add('is-accept-edge');
          path.setAttribute('marker-end', 'url(#arrow-accept)');
          pillBg.classList.add('is-accept');
          textEl.classList.add('is-accept');
        } else {
          path.classList.add('is-active');
          path.setAttribute('marker-end', 'url(#arrow-active)');
          pillBg.classList.add('is-active');
          textEl.classList.add('is-active');
        }
        activeToRaise = group;
      } else if (isVisited) {
        path.classList.add('is-visited');
        path.setAttribute('marker-end', 'url(#arrow-visited)');
        visitedToRaise.push(group);
      } else {
        path.setAttribute('marker-end', 'url(#arrow-default)');
      }
    }

    // Elevate visited & active edges above shared inactive bus trunks
    if (edgesLayer) {
      for (const g of visitedToRaise) edgesLayer.appendChild(g);
      if (activeToRaise) edgesLayer.appendChild(activeToRaise);
    }

    dom.dynamicDeadLayer.replaceChildren();
    if (sim.trapInfo && sim.trapInfo.fromState !== 'q_acc' && sim.trapInfo.fromState !== 'q_s3z') {
      drawDynamicDeadPath(sim.trapInfo.fromState, sim.trapInfo.char);
    }
  }

  function drawDynamicDeadPath(fromState, rejectedChar) {
    const pFrom = NODE_POS[fromState];
    const pDead = NODE_POS.q_dead;
    const gFrom = getNodeGeom(fromState);
    const halfW = gFrom.shape === 'rect' ? gFrom.w / 2 : gFrom.outerR;
    const halfH = gFrom.shape === 'rect' ? gFrom.h / 2 : gFrom.outerR;
    const deadTopY = pDead.y - 19;
    let d = '';

    if (pFrom.row === 1 || pFrom.row === 2) {
      const gutterY = pFrom.row === 1 ? 245 : 622;
      const useLeft = pFrom.x <= 460;
      const marginX = useLeft ? 16 : 1142;
      const busDir = marginX < pDead.x ? 6 : -6;

      if (pFrom.stack) {
        const exitRight = pFrom.stack === 'dd' || pFrom.stack === 'yeven' || pFrom.stack === 'm1l';
        const edgeX = pFrom.x + (exitRight ? halfW : -halfW);
        const channelMap = { chan: 186, yeven: 822, m1l: 1122, m0: 84, dcap: 382, dd: 816 };
        const channelX = channelMap[pFrom.stack] || (pFrom.x + (exitRight ? 42 : -42));
        const sx = exitRight ? 6 : -6;
        const gDir = channelX > marginX ? -6 : 6;
        d = `M ${edgeX} ${pFrom.y} L ${channelX - sx} ${pFrom.y} Q ${channelX} ${pFrom.y} ${channelX} ${pFrom.y + 6} L ${channelX} ${gutterY - 6} Q ${channelX} ${gutterY} ${channelX + gDir} ${gutterY} L ${marginX - gDir} ${gutterY} Q ${marginX} ${gutterY} ${marginX} ${gutterY + 6} L ${marginX} 806 Q ${marginX} 812 ${marginX + busDir} 812 L ${pDead.x - busDir} 812 Q ${pDead.x} 812 ${pDead.x} 818 L ${pDead.x} ${deadTopY - 2}`;
      } else {
        const startY = pFrom.y + halfH;
        const dirX = useLeft ? -6 : 6;
        d = `M ${pFrom.x} ${startY} L ${pFrom.x} ${gutterY - 6} Q ${pFrom.x} ${gutterY} ${pFrom.x + dirX} ${gutterY} L ${marginX - dirX} ${gutterY} Q ${marginX} ${gutterY} ${marginX} ${gutterY + 6} L ${marginX} 806 Q ${marginX} 812 ${marginX + busDir} 812 L ${pDead.x - busDir} 812 Q ${pDead.x} 812 ${pDead.x} 818 L ${pDead.x} ${deadTopY - 2}`;
      }
    } else {
      const startY = pFrom.y + halfH;
      const dropX = pFrom.track === 'top' ? pFrom.x + 30 : pFrom.x;
      if (pFrom.track === 'top') {
        d = `M ${pFrom.x} ${startY} L ${pFrom.x} 706 Q ${pFrom.x} 712 ${pFrom.x + 6} 712 L ${dropX - 6} 712 Q ${dropX} 712 ${dropX} 718 L ${dropX} 806 Q ${dropX} 812 ${dropX - 6} 812 L ${pDead.x + 6} 812 Q ${pDead.x} 812 ${pDead.x} 818 L ${pDead.x} ${deadTopY - 2}`;
      } else {
        const busDir = dropX < pDead.x ? 6 : -6;
        d = `M ${dropX} ${startY} L ${dropX} 806 Q ${dropX} 812 ${dropX + busDir} 812 L ${pDead.x - busDir} 812 Q ${pDead.x} 812 ${pDead.x} 818 L ${pDead.x} ${deadTopY - 2}`;
      }
    }

    dom.dynamicDeadLayer.appendChild(svgEl('path', {
      d,
      class: 'edge-dynamic-dead',
      'marker-end': 'url(#arrow-dead)'
    }));

    const fromSub = getStateSub(fromState);
    const charDisp = formatCharDisplay(rejectedChar);
    const badgePlainLen = 1 + fromSub.length * 0.78 + 7 + charDisp.length;
    const badgeWidth = Math.max(82, badgePlainLen * 6.8 + 14);
    const badgeBg = svgEl('rect', {
      x: pDead.x - badgeWidth / 2,
      y: 818,
      width: badgeWidth,
      height: 19,
      rx: 4,
      class: 'edge-label-bg is-dead'
    });
    const badgeLabel = svgEl('text', {
      x: pDead.x,
      y: 830.5,
      class: 'edge-label is-dead',
      'text-anchor': 'middle'
    });
    badgeLabel.appendChild(document.createTextNode('q'));
    const bSub = svgEl('tspan', { class: 'edge-label-sub', dy: '2.3' });
    bSub.textContent = fromSub;
    const bRest = svgEl('tspan', { dy: '-2.3' });
    bRest.textContent = ` on '${charDisp}'`;
    badgeLabel.append(bSub, bRest);

    dom.dynamicDeadLayer.append(badgeBg, badgeLabel);
  }

  // =========================================================================
  // 6. Event Wiring & Initialization
  // =========================================================================
  dom.input.addEventListener('input', () => {
    resetSimulation(dom.input.value);
  });

  dom.input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      instantValidate();
    }
  });

  for (const btn of dom.sampleBtns) {
    btn.addEventListener('click', () => {
      const sample = btn.dataset.sample || '';
      dom.input.value = sample;
      resetSimulation(sample);
    });
  }

  if (dom.btnBack) {
    dom.btnBack.addEventListener('click', () => {
      stepBack();
    });
  }

  dom.btnStep.addEventListener('click', () => {
    stopAutoRun();
    stepOnce();
  });

  if (typeof window !== 'undefined') {
    window.addEventListener('keydown', (e) => {
      const tag = e.target && e.target.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        stopAutoRun();
        stepOnce();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepBack();
      }
    });
  }

  dom.btnAutorun.addEventListener('click', () => {
    startAutoRun();
  });

  dom.btnInstant.addEventListener('click', () => {
    instantValidate();
  });

  dom.btnReset.addEventListener('click', () => {
    resetSimulation(dom.input.value);
  });

  dom.speedSelect.addEventListener('change', () => {
    if (sim.autoTimer !== null) {
      stopAutoRun();
      startAutoRun();
    }
  });

  if (dom.formalDetails && dom.summaryToggle) {
    dom.formalDetails.addEventListener('toggle', () => {
      dom.summaryToggle.textContent = dom.formalDetails.open ? 'Collapse' : 'Expand';
    });
  }

  function setDiagramZoom(zoomed) {
    if (!dom.stageFocusGrid || !dom.btnZoomDiagram) return;
    dom.stageFocusGrid.classList.toggle('is-zoomed', zoomed);
    document.body.classList.toggle('has-zoom-overlay', zoomed);
    dom.btnZoomDiagram.classList.toggle('is-active', zoomed);
    dom.btnZoomDiagram.setAttribute('aria-pressed', String(zoomed));
    if (dom.btnZoomLabel) {
      dom.btnZoomLabel.textContent = zoomed ? 'Exit Zoom' : 'Zoom';
    }
  }

  if (dom.btnZoomDiagram) {
    dom.btnZoomDiagram.addEventListener('click', () => {
      const next = !dom.stageFocusGrid.classList.contains('is-zoomed');
      setDiagramZoom(next);
    });
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && dom.stageFocusGrid && dom.stageFocusGrid.classList.contains('is-zoomed')) {
        setDiagramZoom(false);
      }
    });
  }

  buildDiagram(inspectState);

  const params = new URLSearchParams(window.location.search);
  const queryCode = params.get('code');
  if (queryCode !== null) {
    dom.input.value = queryCode;
    resetSimulation(queryCode);
    instantValidate();
  } else {
    resetSimulation(dom.input.value);
  }
  } // end initSolutionPage

  // =========================================================================
  // 7. Page Router Initialization
  // =========================================================================
  if (document.getElementById('msme-form')) {
    initMsmePage();
  } else if (document.getElementById('dfa-svg')) {
    initSolutionPage();
  }
})();
