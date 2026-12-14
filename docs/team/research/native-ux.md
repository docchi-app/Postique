# Native iOS/Android UX for the Capacitor app (research 2026-12-14, Sonnet helper)
Confidence: only items marked [v] were confirmed by search; the rest is from HIG/Material knowledge. Verify numbers against
developer.apple.com/design, developer.android.com and capacitorjs.com/docs/v8 before building.

| Area | Postique rule |
|---|---|
| Nav | No tab bar in editor. Browse may get a bottom bar (only if we add sections). Editor = full-screen push, Close (X) + Save CTA. |
| Sheets | One bottom-sheet component: grabber 36×5, snap 50% / 92% dvh, drag-to-dismiss velocity ~0.5 px/ms, radius 24, scrim .5. Filter/colour/words/share use it. |
| Back | Capacitor App `backButton`: close sheet → leave editor (confirm discard if edited). iOS edge-swipe back (WKWebView gesture or custom edge-pan; unverified). Android 15/16 predictive back. |
| Safe areas | Edge-to-edge (Android 15 SDK 35 mandatory); `viewport-fit=cover`; pad with env() + edge-to-edge inset plugin; UIKit auto-inset OR CSS padding, not both [v]. |
| Touch | ≥48 CSS px everywhere; ::after hit-slop on small icons. |
| Press | `html[data-platform]`. iOS: scale .97 + opacity .8 on pointerdown. Android: lime ripple 12%. |
| Haptics | tab/segment, slider detent → selection/SEGMENT_TICK; CTA press, sheet snap → light; photo added/template applied → medium/CONFIRM; export success → success/CONFIRM; error → error/REJECT; reorder pickup → rigid/GESTURE_START. Max ~1 per 50 ms; respect system off; user toggle. |
| Scroll | body/html `overscroll-behavior: none`; inner scrollers `contain`; fixed 100dvh shell. |
| Type | rem, base 16; clamp() display; test 130% and 200% system font scale. |
| Motion | keep 180/320/520 + springs; add --dur-press 90ms; reduced-motion → 0. |
| Photos | System pickers only (PHPicker / Android Photo Picker, no permission); never full-library access; iOS limited-access "Manage selected photos". |
| Permissions | In-context priming card before OS prompt, only at point of use; "Not now"; Settings link after denial. |
| Share | Export to temp file → Share plugin with file URL; quick targets: Save to Photos, Instagram Stories, WhatsApp. |
| Dark | status bar light content; Android nav bar transparent + light icons; `color-scheme: dark`; splash + WebView bg #0b0b0c. |
| Bars | iOS 26-style glass: rgba(22,22,24,.72) + blur(20px) saturate(1.4); opaque #161618 on low-end Android. |

## Web giveaways to kill (checklist)
user-select none + -webkit-touch-callout none on chrome [v] · tap-highlight transparent [v] · touch-action manipulation [v] ·
images draggable=false, own long-press · no body bounce, 100dvh shell [v] · bars fixed inside shell, not document · Keyboard resize none/native +
visualViewport [v options exist] · inputs ≥16px (no zoom) · :focus-visible only · no white flash on launch · skeletons at final size ·
no hover-only states, cursor default · disable browser pull-to-refresh.

## Proposed design-system tokens
--safe-top/right/bottom/left: env(safe-area-inset-*) · --tap-min 48px · --hit-slop 8px · --press-scale-ios .97 · --press-opacity .8 ·
--ripple rgba(215,255,61,.12) · --sheet-radius 24px · --scrim rgba(0,0,0,.5) · --detent-mid 50dvh · --detent-full 92dvh · --dur-press 90ms.
Helpers: haptic(kind), platform attr from Capacitor.getPlatform(), reduced-motion wrapper.

Sources: blog.google M3 Expressive launch; androidauthority/9to5google M3 Expressive; capawesome text-interaction; capgo safe-area guide;
dev.to capawesome edge-to-edge guide; capacitorjs.com/docs/v8/config; Apple Safari text-size doc.
Not researched live: CapCut/Edits/VSCO/SCRL/Canva flows (pattern summary only).
