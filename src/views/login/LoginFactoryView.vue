<template>
  <div class="login-factory">
    <svg class="factory-scene" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-label="酷炫版等距数字工厂">
      <defs>
        <radialGradient id="vf-aura1" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#3a7bff" stop-opacity="0.36" />
          <stop offset="100%" stop-color="#3a7bff" stop-opacity="0" />
        </radialGradient>
        <radialGradient id="vf-aura2" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#9068f3" stop-opacity="0.3" />
          <stop offset="100%" stop-color="#9068f3" stop-opacity="0" />
        </radialGradient>
        <radialGradient id="vf-floorGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#2fb8ff" stop-opacity="0.34" />
          <stop offset="55%" stop-color="#3a6cff" stop-opacity="0.12" />
          <stop offset="100%" stop-color="#3a6cff" stop-opacity="0" />
        </radialGradient>
        <linearGradient id="vf-topFace" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#3aa6e8" stop-opacity="0.8" />
          <stop offset="100%" stop-color="#123f78" stop-opacity="0.86" />
        </linearGradient>
        <linearGradient id="vf-leftFace" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#11598f" stop-opacity="0.9" />
          <stop offset="100%" stop-color="#062b52" stop-opacity="0.95" />
        </linearGradient>
        <linearGradient id="vf-rightFace" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#0b4272" stop-opacity="0.95" />
          <stop offset="100%" stop-color="#03182f" stop-opacity="0.98" />
        </linearGradient>
        <linearGradient id="vf-beamGrad" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stop-color="#6ce8ff" stop-opacity="0.55" />
          <stop offset="45%" stop-color="#6ce8ff" stop-opacity="0.14" />
          <stop offset="100%" stop-color="#6ce8ff" stop-opacity="0" />
        </linearGradient>
        <linearGradient id="vf-beamPurple" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stop-color="#ad95f6" stop-opacity="0.5" />
          <stop offset="50%" stop-color="#ad95f6" stop-opacity="0.12" />
          <stop offset="100%" stop-color="#ad95f6" stop-opacity="0" />
        </linearGradient>
        <linearGradient id="vf-flowA" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#35dcff" stop-opacity="0.1" />
          <stop offset="45%" stop-color="#7ce9ff" />
          <stop offset="100%" stop-color="#ad95f6" stop-opacity="0.25" />
        </linearGradient>
        <linearGradient id="vf-flowB" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#ffc76b" stop-opacity="0.12" />
          <stop offset="50%" stop-color="#ffd98a" />
          <stop offset="100%" stop-color="#35dcff" stop-opacity="0.2" />
        </linearGradient>
        <linearGradient id="vf-reflect" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#4fb8ff" stop-opacity="0.28" />
          <stop offset="100%" stop-color="#4fb8ff" stop-opacity="0" />
        </linearGradient>
        <filter id="vf-glow" x="-80%" y="-80%" width="260%" height="260%">
          <feGaussianBlur stdDeviation="5" result="b" />
          <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
        <filter id="vf-bigGlow" x="-120%" y="-120%" width="340%" height="340%">
          <feGaussianBlur stdDeviation="13" result="b" />
          <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
        <filter id="vf-blur12" x="-80%" y="-80%" width="260%" height="260%">
          <feGaussianBlur stdDeviation="12" />
        </filter>
        <filter id="vf-reflectionBlur" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="3.5" />
        </filter>
      </defs>

      <ellipse cx="500" cy="380" rx="480" ry="360" fill="url(#vf-aura1)" />
      <ellipse cx="880" cy="480" rx="360" ry="300" fill="url(#vf-aura2)" />

      <g fill="#bfe4ff">
        <circle cx="120" cy="120" r="1.2" opacity="0.7" /><circle cx="260" cy="80" r="0.9" opacity="0.5" />
        <circle cx="430" cy="130" r="1.1" opacity="0.6" /><circle cx="610" cy="70" r="0.8" opacity="0.5" />
        <circle cx="780" cy="120" r="1.3" opacity="0.7" /><circle cx="950" cy="90" r="0.9" opacity="0.5" />
        <circle cx="1120" cy="150" r="1.1" opacity="0.6" /><circle cx="1280" cy="100" r="0.8" opacity="0.45" />
        <circle cx="1420" cy="160" r="1.2" opacity="0.6" /><circle cx="180" cy="240" r="0.8" opacity="0.4" />
        <circle cx="340" cy="290" r="1" opacity="0.5" /><circle cx="1020" cy="260" r="0.9" opacity="0.45" />
        <circle cx="1360" cy="320" r="1" opacity="0.5" /><circle cx="1500" cy="220" r="0.8" opacity="0.4" />
      </g>

      <ellipse cx="520" cy="628" rx="500" ry="118" fill="url(#vf-floorGlow)" />

      <g stroke="#3a9fd0" stroke-width="0.85" opacity="0.38">
        <path d="M-340 548 L40 788 M-140 548 L240 788 M60 548 L440 788 M260 548 L640 788 M460 548 L840 788 M660 548 L1040 788 M860 548 L1240 788 M1060 548 L1440 788 M1260 548 L1640 788" fill="none" />
        <path d="M100 548 L-280 788 M300 548 L-80 788 M500 548 L120 788 M700 548 L320 788 M900 548 L520 788 M1100 548 L720 788 M1300 548 L920 788 M1500 548 L1120 788 M1700 548 L1320 788" fill="none" />
      </g>

      <g fill="none" transform="translate(0,1240) scale(1,-1)" opacity="0.35" filter="url(#vf-reflectionBlur)">
        <polygon points="520,329 620,377 520,425 420,377" fill="url(#vf-reflect)" stroke="#4fb8ff" stroke-width="1" />
        <polygon points="520,425 620,377 620,532 520,580" fill="url(#vf-reflect)" stroke="#2f8fb8" stroke-width="0.8" />
        <polygon points="520,425 420,377 420,532 520,580" fill="url(#vf-reflect)" stroke="#2f8fb8" stroke-width="0.8" />
        <polygon points="730,307 800,341 730,375 660,341" fill="url(#vf-reflect)" stroke="#4fb8ff" stroke-width="1" />
        <polygon points="730,375 800,341 800,446 730,480" fill="url(#vf-reflect)" stroke="#2f8fb8" stroke-width="0.8" />
        <polygon points="300,325 362,355 300,385 238,355" fill="url(#vf-reflect)" stroke="#4fb8ff" stroke-width="1" />
      </g>

      <g fill="none" stroke="#2f9fd0" opacity="0.42">
        <ellipse cx="520" cy="604" rx="392" ry="82" stroke-width="1.2" />
        <ellipse cx="520" cy="604" rx="300" ry="62" stroke-width="1" />
        <ellipse cx="520" cy="604" rx="205" ry="42" stroke-width="0.9" />
      </g>
      <g fill="none" stroke="#7ce9ff" stroke-width="1.6" opacity="0.85" filter="url(#vf-glow)">
        <path d="M520 522 A 392 82 0 0 1 780 578" />
        <path d="M520 562 A 300 62 0 0 0 300 604" />
      </g>

      <g class="vf-beams" opacity="0.9">
        <path d="M300 325 L300 190 L280 150 L320 150 Z" fill="url(#vf-beamGrad)" />
        <path d="M730 307 L730 165 L712 128 L748 128 Z" fill="url(#vf-beamPurple)" />
        <path d="M520 329 L520 176 L494 126 L546 126 Z" fill="url(#vf-beamGrad)" />
        <path d="M850 450 L850 345 L838 318 L862 318 Z" fill="url(#vf-beamGrad)" />
      </g>

      <g stroke-linejoin="round">
        <polygon points="300,325 362,355 300,385 238,355" fill="url(#vf-topFace)" stroke="#8ef4ff" stroke-width="1.4" />
        <polygon points="300,385 362,355 362,440 300,470" fill="url(#vf-rightFace)" stroke="#48b0e0" stroke-width="1" />
        <polygon points="300,385 238,355 238,440 300,470" fill="url(#vf-leftFace)" stroke="#5cd6ff" stroke-width="1" />
        <g stroke="#7ce9ff" stroke-width="1.2" opacity="0.8"><path d="M312 398 L312 455 M330 389 L330 461 M348 380 L348 448" fill="none" /></g>

        <polygon points="730,307 800,341 730,375 660,341" fill="url(#vf-topFace)" stroke="#8ef4ff" stroke-width="1.4" />
        <polygon points="730,375 800,341 800,446 730,480" fill="url(#vf-rightFace)" stroke="#48b0e0" stroke-width="1" />
        <polygon points="730,375 660,341 660,446 730,480" fill="url(#vf-leftFace)" stroke="#5cd6ff" stroke-width="1" />
        <g stroke="#baa3f8" stroke-width="1.2" opacity="0.85"><path d="M744 392 L744 462 M766 381 L766 470 M786 372 L786 450" fill="none" /></g>

        <polygon points="230,504 278,527 230,550 182,527" fill="url(#vf-topFace)" stroke="#8ef4ff" stroke-width="1.3" />
        <polygon points="230,550 278,527 278,587 230,610" fill="url(#vf-rightFace)" stroke="#48b0e0" stroke-width="1" />
        <polygon points="230,550 182,527 182,587 230,610" fill="url(#vf-leftFace)" stroke="#5cd6ff" stroke-width="1" />

        <polygon points="850,450 902,475 850,500 798,475" fill="url(#vf-topFace)" stroke="#8ef4ff" stroke-width="1.3" />
        <polygon points="850,500 902,475 902,545 850,570" fill="url(#vf-rightFace)" stroke="#48b0e0" stroke-width="1" />
        <polygon points="850,500 798,475 798,545 850,570" fill="url(#vf-leftFace)" stroke="#5cd6ff" stroke-width="1" />

        <polygon points="520,329 620,377 520,425 420,377" fill="url(#vf-topFace)" stroke="#b4f6ff" stroke-width="2" />
        <polygon points="520,425 620,377 620,532 520,580" fill="url(#vf-rightFace)" stroke="#5cd6ff" stroke-width="1.3" />
        <polygon points="520,425 420,377 420,532 520,580" fill="url(#vf-leftFace)" stroke="#7ce9ff" stroke-width="1.3" />
        <g stroke="#8ef4ff" stroke-width="1.5" opacity="0.9"><path d="M544 445 L544 552 M572 431 L572 566 M600 417 L600 544 M496 445 L496 552 M468 431 L468 566 M440 417 L440 544" fill="none" /></g>
        <g stroke="#ffc76b" stroke-width="1.2" opacity="0.75"><path d="M556 460 L556 500 M584 448 L584 488 M508 460 L508 500 M480 448 L480 488" fill="none" /></g>
      </g>

      <g fill="none" stroke="url(#vf-flowA)" stroke-width="2.8" filter="url(#vf-glow)">
        <path id="vf-flow-1" d="M520,425 Q400,310 300,385" />
        <path id="vf-flow-2" d="M520,425 Q640,300 730,375" />
        <path id="vf-flow-3" d="M300,385 Q250,458 230,550" />
        <path id="vf-flow-4" d="M730,375 Q806,430 850,500" />
      </g>
      <g fill="none" stroke="url(#vf-flowB)" stroke-width="2.2" filter="url(#vf-glow)">
        <path id="vf-flow-5" d="M520,425 Q710,392 850,500" />
        <path id="vf-flow-6" d="M520,425 Q420,470 230,550" />
      </g>
      <g fill="#c8f6ff" filter="url(#vf-bigGlow)">
        <circle r="4.5"><animateMotion dur="3.6s" repeatCount="indefinite"><mpath href="#vf-flow-1" /></animateMotion></circle>
        <circle r="4.5"><animateMotion dur="4.2s" repeatCount="indefinite"><mpath href="#vf-flow-2" /></animateMotion></circle>
        <circle r="4"><animateMotion dur="3.2s" repeatCount="indefinite"><mpath href="#vf-flow-3" /></animateMotion></circle>
        <circle r="4"><animateMotion dur="3.8s" repeatCount="indefinite"><mpath href="#vf-flow-4" /></animateMotion></circle>
        <circle r="4"><animateMotion dur="4.6s" repeatCount="indefinite" begin="-1.4s"><mpath href="#vf-flow-5" /></animateMotion></circle>
        <circle r="3.6"><animateMotion dur="3.4s" repeatCount="indefinite" begin="-0.8s"><mpath href="#vf-flow-6" /></animateMotion></circle>
      </g>
      <g fill="#ffd98a" filter="url(#vf-glow)">
        <circle r="1.8"><animateMotion dur="3.6s" repeatCount="indefinite"><mpath href="#vf-flow-1" /></animateMotion></circle>
        <circle r="1.8"><animateMotion dur="4.2s" repeatCount="indefinite"><mpath href="#vf-flow-2" /></animateMotion></circle>
        <circle r="1.6"><animateMotion dur="4.6s" repeatCount="indefinite" begin="-1.4s"><mpath href="#vf-flow-5" /></animateMotion></circle>
      </g>

      <g class="vf-core" transform="translate(520,176)">
        <ellipse rx="74" ry="26" fill="none" stroke="#6fdcff" stroke-width="1" opacity="0.5" />
        <g class="vf-core-ring">
          <ellipse rx="58" ry="58" fill="none" stroke="#9068f3" stroke-width="1.2" opacity="0.65" transform="rotate(-18)" />
        </g>
        <g class="vf-core-ring-reverse">
          <ellipse rx="66" ry="22" fill="none" stroke="#b4f6ff" stroke-width="1.6" opacity="0.9" transform="rotate(28)" filter="url(#vf-glow)" />
        </g>
        <circle r="34" fill="#0a2244" fill-opacity="0.7" stroke="#6fdcff" stroke-width="1.4" />
        <circle r="25" fill="none" stroke="#9068f3" stroke-width="1" opacity="0.7" />
        <path d="M-25 0 A 25 25 0 0 1 12 -22" fill="none" stroke="#7ce9ff" stroke-width="2.6" filter="url(#vf-glow)" />
        <circle r="7" fill="#b4f6ff" filter="url(#vf-bigGlow)" />
        <circle r="2.5" fill="#fff" />
        <g stroke="#6fdcff" stroke-width="1.4" opacity="0.8">
          <path d="M0 -34 L0 -42 M0 34 L0 42 M-34 0 L-42 0 M34 0 L42 0" />
        </g>
        <text x="0" y="-52" text-anchor="middle" fill="#9fd8f5" font-size="10" letter-spacing="2">DATA CORE</text>
      </g>

      <g font-family="Inter, PingFang SC, sans-serif">
        <g>
          <path d="M520 124 L520 108" fill="none" stroke="#9068f3" stroke-width="0.8" stroke-dasharray="2 2" opacity="0.7" />
          <rect x="360" y="236" width="216" height="52" rx="8" fill="#0a1c3e" fill-opacity="0.9" stroke="#6fdcff" stroke-width="1" />
          <rect x="360" y="236" width="3" height="52" rx="1.5" fill="#3ce0a8" />
          <circle cx="382" cy="262" r="4" fill="#3ce0a8" filter="url(#vf-glow)" />
          <text x="396" y="259" fill="#9dc5db" font-size="11">产能负载</text>
          <text x="396" y="276" fill="#eafdff" font-size="16" font-weight="600">98.6%</text>
          <text x="542" y="274" fill="#3ce0a8" font-size="11">↑ 1.2%</text>
          <path d="M470 268 L480 264 L490 267 L500 258 L510 261 L520 254 L544 256" fill="none" stroke="#3ce0a8" stroke-width="1.2" opacity="0.8" />
        </g>
        <g>
          <path d="M730 307 L730 288" fill="none" stroke="#9068f3" stroke-width="0.8" stroke-dasharray="2 2" opacity="0.7" />
          <rect x="664" y="236" width="184" height="52" rx="8" fill="#0a1c3e" fill-opacity="0.9" stroke="#9068f3" stroke-width="1" />
          <rect x="664" y="236" width="3" height="52" rx="1.5" fill="#ffc76b" />
          <circle cx="686" cy="262" r="4" fill="#ffc76b" filter="url(#vf-glow)" />
          <text x="700" y="259" fill="#9dc5db" font-size="11">实时能耗</text>
          <text x="700" y="276" fill="#eafdff" font-size="16" font-weight="600">2,748</text>
          <text x="808" y="274" fill="#ffc76b" font-size="11">kWh</text>
        </g>
        <g>
          <path d="M850 450 L850 420" fill="none" stroke="#6fdcff" stroke-width="0.8" stroke-dasharray="2 2" opacity="0.7" />
          <rect x="766" y="368" width="184" height="52" rx="8" fill="#0a1c3e" fill-opacity="0.9" stroke="#6fdcff" stroke-width="1" />
          <rect x="766" y="368" width="3" height="52" rx="1.5" fill="#5a8cff" />
          <circle cx="788" cy="394" r="4" fill="#5a8cff" filter="url(#vf-glow)" />
          <text x="802" y="391" fill="#9dc5db" font-size="11">设备在线</text>
          <text x="802" y="408" fill="#eafdff" font-size="16" font-weight="600">96.2%</text>
          <text x="912" y="406" fill="#5a8cff" font-size="11">246/256</text>
        </g>
      </g>

      <g opacity="0.55">
        <path d="M1030 196 L1112 312 L1004 404 M1112 312 L1210 232 L1290 430" fill="none" stroke="#5a8cff" stroke-width="0.7" />
        <g fill="#9068f3"><circle cx="1030" cy="196" r="2.6" /><circle cx="1112" cy="312" r="3" /><circle cx="1004" cy="404" r="2.2" /><circle cx="1210" cy="232" r="2.4" /><circle cx="1290" cy="430" r="3" /></g>
        <g fill="none" stroke="#9068f3" stroke-width="0.9" opacity="0.75">
          <path d="M1112 292 l10 10 -10 10 -10 -10 Z" /><path d="M1290 410 l10 10 -10 10 -10 -10 Z" />
        </g>
      </g>

      <g opacity="0.7">
        <circle cx="140" cy="560" r="46" fill="#3a7bff" opacity="0.06" filter="url(#vf-blur12)" />
        <circle cx="980" cy="170" r="58" fill="#9068f3" opacity="0.08" filter="url(#vf-blur12)" />
        <circle cx="1360" cy="620" r="52" fill="#3a7bff" opacity="0.07" filter="url(#vf-blur12)" />
        <circle cx="260" cy="760" r="38" fill="#6fdcff" opacity="0.06" filter="url(#vf-blur12)" />
      </g>
    </svg>

    <div class="vf-vignette" aria-hidden="true" />

    <div class="vf-brand">
      <svg viewBox="0 0 40 44" aria-hidden="true">
        <defs>
          <linearGradient id="vf-lg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#7ce9ff" />
            <stop offset="100%" stop-color="#9068f3" />
          </linearGradient>
        </defs>
        <path d="M20 1.5 37 11v22L20 42.5 3 33V11Z" fill="url(#vf-lg)" opacity="0.32" />
        <path d="M20 1.5 37 11v22L20 42.5 3 33V11Z" fill="none" stroke="#7ce9ff" stroke-width="1.8" />
        <path d="m20 9 10 6v14l-10 6-10-6V15Z" fill="none" stroke="#b4f6ff" stroke-width="1.2" />
        <path d="m20 14 5 3v10l-5 3-5-3V17Z" fill="#7ce9ff" opacity="0.7" />
      </svg>
      <div class="vf-brand-text">
        <strong>智造脉搏</strong>
        <span>SMART PULSE</span>
      </div>
    </div>

    <section class="vf-hero">
      <h1>构建更智能的<br /><em>企业数字未来</em></h1>
      <div class="vf-hero-bar" />
      <p>BUILD A SMARTER<br />ENTERPRISE DIGITAL FUTURE</p>
      <div class="vf-hero-tags">
        <span>数据驱动</span><i /><span>智能决策</span><i /><span>高效协同</span>
      </div>
    </section>

    <div class="vf-foot">
      <span>TECHNOLOGY EMPOWERS BUSINESS</span><i /><span>AI × CLOUD × DATA × SECURITY</span>
    </div>

    <section class="vf-card-zone">
      <div class="vf-card">
        <div class="vf-shield">
          <svg viewBox="0 0 64 64" aria-hidden="true">
            <defs>
              <linearGradient id="vf-sg" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stop-color="#9ceaff" />
                <stop offset="55%" stop-color="#35dcff" />
                <stop offset="100%" stop-color="#9068f3" />
              </linearGradient>
            </defs>
            <path d="M32 3 55 13v19c0 14-10 24-23 29C19 56 9 46 9 32V13Z" fill="url(#vf-sg)" opacity="0.26" />
            <path d="M32 3 55 13v19c0 14-10 24-23 29C19 56 9 46 9 32V13Z" fill="none" stroke="url(#vf-sg)" stroke-width="2" />
            <path d="m35 15-13 21h9l-3 14 14-23h-9Z" fill="url(#vf-sg)" />
          </svg>
        </div>

        <h2 class="vf-card-title">管理后台 <span>Admin Console</span></h2>
        <div class="vf-card-rule"><i /><b /><i /></div>

        <div class="vf-card-form">
          <div class="vf-field" :class="{ 'is-focused': focusField === 'username' }">
            <a-input
              v-model="form.username"
              size="large"
              placeholder="请输入账号"
              allow-clear
              autocomplete="username"
              @focus="focusField = 'username'"
              @blur="focusField = ''"
              @press-enter="doLogin"
            >
              <template #prefix>
                <svg class="vf-field-icon" viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="12" cy="8" r="3.4" fill="none" stroke="currentColor" stroke-width="1.6" />
                  <path d="M5 20c0-3.6 3-6 7-6s7 2.4 7 6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
                </svg>
              </template>
            </a-input>
          </div>

          <div class="vf-field" :class="{ 'is-focused': focusField === 'password' }">
            <a-input-password
              v-model="form.password"
              size="large"
              placeholder="请输入密码"
              autocomplete="current-password"
              @focus="focusField = 'password'"
              @blur="focusField = ''"
              @press-enter="doLogin"
            >
              <template #prefix>
                <svg class="vf-field-icon" viewBox="0 0 24 24" aria-hidden="true">
                  <rect x="5" y="10" width="14" height="10" rx="2" fill="none" stroke="currentColor" stroke-width="1.6" />
                  <path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
                  <circle cx="12" cy="15" r="1.2" fill="currentColor" />
                </svg>
              </template>
            </a-input-password>
          </div>

          <Transition name="vf-err">
            <div v-if="errorText" class="vf-error">{{ errorText }}</div>
          </Transition>

          <div class="vf-row">
            <a-checkbox v-model="remember">记住我</a-checkbox>
            <a-link class="vf-forgot" @click="onForgot">忘记密码?</a-link>
          </div>

          <a-button class="vf-submit" type="primary" size="large" long :loading="loading" @click="doLogin">
            <span class="vf-btn-label">登 录</span>
          </a-button>

          <button class="vf-demo-btn" type="button" @click="fillDemoAccount">
            <span class="vf-demo-dot" />
            使用测试账号（admin / 123456）
          </button>

          <p class="vf-agreement">登录代表同意 <a>《用户协议》</a> 和 <a>《隐私政策》</a></p>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Message } from '@arco-design/web-vue'
import { loginApi } from '@/api'
import { setToken } from '@/utils/auth'

const router = useRouter()
const route = useRoute()

const form = reactive({ username: '', password: '' })
const remember = ref(true)
const loading = ref(false)
const focusField = ref('')
const errorText = ref('')

async function doLogin() {
  if (loading.value) return
  if (!form.username.trim()) {
    errorText.value = '请输入账号'
    return
  }
  if (!form.password.trim()) {
    errorText.value = '请输入密码'
    return
  }

  loading.value = true
  errorText.value = ''
  try {
    // 登录改为走接口（mock 模式由 mock adapter 校验），不再本地判断
    const result = await loginApi({ username: form.username.trim(), password: form.password.trim() })
    setToken(result.token)
    if (remember.value) localStorage.setItem('sp_remember', form.username.trim())
    Message.success('登录成功')
    const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : '/home'
    router.push(redirect)
  } catch {
    // 账号或密码错误：请求拦截器已跳过登录接口的提示，这里统一显示
    errorText.value = '账号或密码错误，请重试'
  } finally {
    loading.value = false
  }
}

function onForgot() {
  Message.info('请联系系统管理员重置密码')
}

function fillDemoAccount() {
  form.username = 'admin'
  form.password = '123456'
  errorText.value = ''
  Message.success('已填入测试账号')
}
</script>

<style scoped lang="scss">
.login-factory {
  position: relative;
  width: 100vw;
  height: 100vh;
  min-height: 640px;
  overflow: hidden;
  background:
    radial-gradient(ellipse 42% 48% at 36% 40%, rgba(28, 76, 190, 0.34), transparent 72%),
    radial-gradient(ellipse 34% 40% at 68% 52%, rgba(98, 57, 179, 0.22), transparent 74%),
    radial-gradient(ellipse 30% 34% at 50% 78%, rgba(10, 120, 160, 0.18), transparent 76%),
    linear-gradient(165deg, #060b22 0%, #04081a 45%, #01030c 100%);
  color: #e6f7ff;
  font-family: 'Inter', 'PingFang SC', 'Microsoft YaHei', sans-serif;

  &::before {
    content: '';
    position: absolute;
    inset: 0;
    background:
      linear-gradient(rgba(80, 140, 220, 0.045) 1px, transparent 1px),
      linear-gradient(90deg, rgba(80, 140, 220, 0.045) 1px, transparent 1px);
    background-size: 54px 54px;
    mask-image: radial-gradient(ellipse 76% 80% at 44% 44%, #000 16%, transparent 86%);
  }

  &::after {
    content: '';
    position: absolute;
    inset: 0;
    pointer-events: none;
    background: repeating-linear-gradient(0deg, rgba(140, 200, 255, 0.022) 0, rgba(140, 200, 255, 0.022) 1px, transparent 1px, transparent 3px);
  }

  .factory-scene {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;

    .vf-beams {
      animation: vf-beam-breathe 5s ease-in-out infinite;
    }

    .vf-core-ring {
      transform-origin: 0 0;
      animation: vf-spin 16s linear infinite;
    }

    .vf-core-ring-reverse {
      transform-origin: 0 0;
      animation: vf-spin-reverse 11s linear infinite;
    }
  }

  .vf-vignette {
    position: absolute;
    inset: 0;
    pointer-events: none;
    z-index: 2;
    background: radial-gradient(ellipse 84% 84% at 45% 46%, transparent 44%, rgba(1, 2, 9, 0.72) 100%);
  }

  .vf-brand {
    position: absolute;
    top: 5%;
    left: 4.2%;
    display: flex;
    align-items: center;
    gap: 13px;
    z-index: 5;

    svg {
      width: 46px;
      height: 50px;
      filter: drop-shadow(0 0 16px rgba(80, 200, 255, 0.7));
    }

    .vf-brand-text {
      strong {
        display: block;
        font-size: 21px;
        font-weight: 700;
        letter-spacing: 5px;
        color: #f4fcff;
        text-shadow: 0 0 18px rgba(80, 200, 255, 0.4);
      }

      span {
        display: block;
        margin-top: 3px;
        font-size: 9px;
        letter-spacing: 2.4px;
        color: #7ab1cd;
      }
    }
  }

  .vf-hero {
    position: absolute;
    top: 21%;
    left: 4.2%;
    z-index: 5;

    h1 {
      margin: 0;
      font-size: clamp(32px, 3.3vw, 54px);
      font-weight: 800;
      line-height: 1.24;
      letter-spacing: 1px;
      color: #ffffff;
      text-shadow: 0 4px 30px rgba(1, 4, 14, 0.85), 0 0 40px rgba(60, 150, 255, 0.3);

      em {
        font-style: normal;
        background: linear-gradient(92deg, #a6f0ff 0%, #7ed4ff 46%, #cdbbfa 100%);
        -webkit-background-clip: text;
        background-clip: text;
        color: transparent;
        filter: drop-shadow(0 0 22px rgba(110, 180, 255, 0.4));
      }
    }

    .vf-hero-bar {
      width: 44px;
      height: 3px;
      margin: 18px 0 16px;
      border-radius: 2px;
      background: linear-gradient(90deg, #35dcff, #8368f3);
      box-shadow: 0 0 14px rgba(131, 104, 243, 0.6);
    }

    p {
      margin: 0;
      font-size: 11px;
      line-height: 1.7;
      letter-spacing: 2.2px;
      color: #c2d8ee;
    }

    .vf-hero-tags {
      display: flex;
      gap: 12px;
      margin-top: 40px;
      font-size: 11px;
      letter-spacing: 1px;
      color: #9dc5db;

      i {
        width: 3px;
        height: 3px;
        border-radius: 50%;
        background: #35dcff;
        align-self: center;
        box-shadow: 0 0 8px #35dcff;
      }
    }
  }

  .vf-foot {
    position: absolute;
    bottom: 4%;
    left: 4.2%;
    display: flex;
    align-items: center;
    gap: 11px;
    font-size: 9px;
    letter-spacing: 1.4px;
    color: #5f8caa;
    z-index: 5;

    i {
      width: 3px;
      height: 3px;
      border-radius: 50%;
      background: #35dcff;
    }
  }

  .vf-card-zone {
    position: absolute;
    top: 50%;
    right: 8.5%;
    transform: translateY(-50%);
    width: 348px;
    z-index: 5;

    .vf-card {
      position: relative;
      padding: 34px 32px 26px;
      border: 1px solid rgba(120, 190, 255, 0.3);
      border-radius: 24px;
      background: linear-gradient(155deg, rgba(20, 42, 92, 0.66), rgba(8, 16, 46, 0.84));
      box-shadow:
        0 30px 90px rgba(0, 0, 0, 0.62),
        0 0 90px rgba(60, 90, 220, 0.26),
        inset 0 1px 0 rgba(180, 230, 255, 0.2),
        inset 0 0 50px rgba(60, 100, 200, 0.12);
      backdrop-filter: blur(24px) saturate(150%);

      &::before {
        content: '';
        position: absolute;
        top: 0;
        left: 10%;
        right: 10%;
        height: 1px;
        background: linear-gradient(90deg, transparent, rgba(140, 220, 255, 0.95), transparent);
        box-shadow: 0 0 16px rgba(80, 200, 255, 0.8);
      }

      &::after {
        content: '';
        position: absolute;
        bottom: -1px;
        left: 24%;
        right: 24%;
        height: 1px;
        background: linear-gradient(90deg, transparent, rgba(131, 104, 243, 0.7), transparent);
      }

      .vf-shield {
        width: 64px;
        height: 64px;
        margin: 0 auto 16px;
        filter: drop-shadow(0 0 22px rgba(80, 200, 255, 0.75));

        svg {
          width: 100%;
          height: 100%;
        }
      }

      .vf-card-title {
        margin: 0;
        text-align: center;
        font-size: 20px;
        letter-spacing: 2px;
        color: #f7fdff;
        text-shadow: 0 0 18px rgba(80, 200, 255, 0.3);

        span {
          display: block;
          margin-top: 8px;
          font-size: 10px;
          font-weight: 400;
          letter-spacing: 3px;
          color: #8cc4e2;
        }
      }

      .vf-card-rule {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 7px;
        margin: 18px 0 22px;

        i {
          width: 36px;
          height: 1px;
          background: linear-gradient(90deg, transparent, rgba(80, 200, 255, 0.7));

          &:last-child {
            background: linear-gradient(90deg, rgba(80, 200, 255, 0.7), transparent);
          }
        }

        b {
          width: 5px;
          height: 5px;
          transform: rotate(45deg);
          background: #7ce9ff;
          box-shadow: 0 0 12px #35dcff;
        }
      }

      .vf-card-form {
        :deep(.arco-input-wrapper) {
          height: 44px;
          border: 1px solid rgba(90, 160, 220, 0.38);
          border-radius: 22px;
          background: rgba(4, 14, 40, 0.66);
          transition: border-color 0.25s ease, box-shadow 0.25s ease;

          .arco-input-prefix {
            color: #78b8dd;
            padding-right: 10px;
          }

          .arco-input {
            color: #e6f7ff;
            font-size: 12px;

            &::placeholder {
              color: #668db0;
            }
          }
        }

        .vf-field {
          margin-bottom: 16px;

          &.is-focused {
            :deep(.arco-input-wrapper) {
              border-color: #7ce9ff;
              box-shadow: 0 0 0 3px rgba(131, 104, 243, 0.16), 0 0 18px rgba(131, 104, 243, 0.22);
            }
          }

          .vf-field-icon {
            width: 16px;
            height: 16px;
          }
        }

        .vf-error {
          margin: -8px 0 12px;
          color: #ff8a8a;
          font-size: 12px;
        }

        .vf-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin: 2px 0 18px;
          font-size: 11px;
          color: #9dc5db;

          :deep(.arco-checkbox-label) {
            font-size: 11px;
            color: #9dc5db;
          }

          .vf-forgot {
            font-size: 11px;
            color: #6fdcff;
          }
        }

        .vf-submit {
          position: relative;
          height: 46px;
          overflow: hidden;
          border: none;
          border-radius: 23px;
          background: linear-gradient(96deg, #17d0e8, #2f8cf5 50%, #8368f3);
          box-shadow: 0 10px 32px rgba(47, 140, 245, 0.5), 0 0 28px rgba(131, 104, 243, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.3);
          transition: transform 0.2s ease, box-shadow 0.2s ease;

          &:hover {
            transform: translateY(-1px);
            box-shadow: 0 14px 38px rgba(47, 140, 245, 0.6), 0 0 34px rgba(131, 104, 243, 0.4);
          }

          &::after {
            content: '';
            position: absolute;
            top: 0;
            bottom: 0;
            left: -70%;
            width: 45%;
            transform: skewX(-22deg);
            background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.42), transparent);
            animation: vf-shine 4.5s ease-in-out infinite;
          }

          .vf-btn-label {
            position: relative;
            z-index: 1;
            color: #fff;
            font-size: 15px;
            font-weight: 700;
            letter-spacing: 5px;
          }
        }

        .vf-demo-btn {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          width: 100%;
          height: 32px;
          margin-top: 12px;
          border: 1px dashed rgba(124, 233, 255, 0.38);
          border-radius: 16px;
          background: rgba(124, 233, 255, 0.05);
          color: #9dd9f2;
          font-size: 11px;
          letter-spacing: 0.5px;
          cursor: pointer;
          transition: all 0.2s ease;

          &:hover {
            border-color: #7ce9ff;
            background: rgba(124, 233, 255, 0.14);
            color: #e6faff;
          }

          .vf-demo-dot {
            width: 6px;
            height: 6px;
            border-radius: 50%;
            background: #3ce0a8;
            box-shadow: 0 0 8px #3ce0a8;
          }
        }

        .vf-agreement {
          margin: 16px 0 0;
          text-align: center;
          font-size: 9px;
          color: #7ca4bf;

          a {
            color: #6fdcff;
            cursor: pointer;
          }
        }
      }
    }
  }
}

.vf-err-enter-active,
.vf-err-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}

.vf-err-enter-from,
.vf-err-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}

@keyframes vf-spin {
  to { transform: rotate(360deg); }
}

@keyframes vf-spin-reverse {
  to { transform: rotate(-360deg); }
}

@keyframes vf-beam-breathe {
  0%, 100% { opacity: 0.72; }
  50% { opacity: 1; }
}

@keyframes vf-shine {
  0%, 55% { left: -70%; }
  85%, 100% { left: 130%; }
}

@media (max-width: 1000px) {
  .login-factory {
    min-height: 100vh;

    .vf-hero {
      top: 18%;
    }

    .vf-card-zone {
      right: 6%;
      width: 292px;
    }
  }
}
</style>
